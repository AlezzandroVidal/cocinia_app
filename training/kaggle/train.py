"""Ajuste fino QLoRA de Llama 3.2 3B para el agente Cocinia. Corre en Kaggle con GPU."""

import glob
import json
import os
import shutil
import subprocess
import sys
import time

DATA = os.path.dirname(glob.glob("/kaggle/input/**/train.jsonl", recursive=True)[0])
OUT = "/kaggle/working"
BASE = "unsloth/Llama-3.2-3B-Instruct"
MAX_LEN = 4096
EPOCHS = float(os.environ.get("EPOCHS", "2"))
EVAL_LIMIT = int(os.environ.get("EVAL_LIMIT", "250"))

sys.path.insert(0, DATA)
subprocess.run([sys.executable, "-m", "pip", "install", "-q", "unsloth==2026.11.7"], check=True)

# Unsloth debe importarse antes que transformers para aplicar sus parches
from unsloth import FastLanguageModel, is_bfloat16_supported  # noqa: E402, I001

import torch  # noqa: E402
from datasets import Dataset  # noqa: E402
from offline_eval import first_step, score, summarize  # noqa: E402
from prompt_format import render_prompt, segments  # noqa: E402
from transformers import DataCollatorForSeq2Seq, Trainer, TrainingArguments  # noqa: E402


def log(message):
    print(f"[{time.strftime('%H:%M:%S')}] {message}", flush=True)


def load(split):
    with open(f"{DATA}/{split}.jsonl", encoding="utf-8") as handle:
        return [json.loads(line) for line in handle]


def tokenize(example, tokenizer):
    # Solo lo que escribe el asistente cuenta para la pérdida
    ids, labels = [tokenizer.bos_token_id], [-100]
    for text, trainable in segments(example["messages"], example["tools"]):
        part = tokenizer(text, add_special_tokens=False)["input_ids"]
        ids += part
        labels += part if trainable else [-100] * len(part)
    return {"input_ids": ids, "attention_mask": [1] * len(ids), "labels": labels}


def as_dataset(rows, tokenizer):
    encoded = [tokenize(r, tokenizer) for r in rows]
    kept = [e for e in encoded if len(e["input_ids"]) <= MAX_LEN]
    log(f"{len(kept)} ejemplos ({len(encoded) - len(kept)} descartados por longitud)")
    return Dataset.from_list(kept)


def evaluate(model, tokenizer, rows, label):
    FastLanguageModel.for_inference(model)
    stop = [tokenizer.convert_tokens_to_ids("<|eot_id|>"), tokenizer.eos_token_id]
    results, samples = [], []
    for index, example in enumerate(rows):
        context, expected = first_step(example)
        prompt = render_prompt(context, example["tools"])
        inputs = tokenizer(prompt, return_tensors="pt").to(model.device)
        with torch.no_grad():
            output = model.generate(
                **inputs, max_new_tokens=160, do_sample=False, eos_token_id=stop
            )
        text = tokenizer.decode(output[0][inputs["input_ids"].shape[1] :], skip_special_tokens=True)
        results.append((example["scenario"], score(expected, text)))
        samples.append(
            {"scenario": example["scenario"], "user": context[-1]["content"], "output": text}
        )
        if index % 50 == 0:
            log(f"{label}: {index}/{len(rows)}")
    with open(f"{OUT}/samples-{label}.jsonl", "w", encoding="utf-8") as handle:
        handle.writelines(json.dumps(s, ensure_ascii=False) + "\n" for s in samples)
    return summarize(results)


def train(model, tokenizer, train_rows, validation_rows):
    FastLanguageModel.for_training(model)
    bf16 = is_bfloat16_supported()
    args = TrainingArguments(
        output_dir=f"{OUT}/checkpoints",
        num_train_epochs=EPOCHS,
        per_device_train_batch_size=2,
        per_device_eval_batch_size=2,
        gradient_accumulation_steps=4,
        learning_rate=2e-4,
        # transformers 5: un float menor que 1 es la fracción de pasos de calentamiento
        warmup_steps=0.03,
        lr_scheduler_type="cosine",
        weight_decay=0.01,
        optim="adamw_8bit",
        logging_steps=10,
        eval_strategy="steps",
        eval_steps=100,
        save_strategy="no",
        bf16=bf16,
        fp16=not bf16,
        seed=7,
        report_to="none",
    )
    trainer = Trainer(
        model=model,
        args=args,
        train_dataset=as_dataset(train_rows, tokenizer),
        eval_dataset=as_dataset(validation_rows[:150], tokenizer),
        data_collator=DataCollatorForSeq2Seq(tokenizer, padding=True, label_pad_token_id=-100),
    )
    started = time.time()
    trainer.train()
    return {"runtime_s": round(time.time() - started), "log": trainer.state.log_history}


def plot_loss(history):
    import matplotlib.pyplot as plt

    train = [(h["step"], h["loss"]) for h in history if "loss" in h]
    validation = [(h["step"], h["eval_loss"]) for h in history if "eval_loss" in h]
    plt.figure(figsize=(7, 4))
    plt.plot(*zip(*train, strict=True), label="entrenamiento")
    if validation:
        plt.plot(*zip(*validation, strict=True), marker="o", label="validación")
    plt.xlabel("paso")
    plt.ylabel("pérdida")
    plt.legend()
    plt.tight_layout()
    plt.savefig(f"{OUT}/loss.png", dpi=120)


def export_gguf(model, tokenizer):
    model.save_pretrained(f"{OUT}/lora-adapter")
    tokenizer.save_pretrained(f"{OUT}/lora-adapter")
    model.save_pretrained_gguf(f"{OUT}/gguf", tokenizer, quantization_method="q4_k_m")
    [gguf] = [
        p for p in glob.glob(f"{OUT}/gguf*/**/*.gguf", recursive=True) if "Q4_K_M" in p.upper()
    ]
    shutil.move(gguf, f"{OUT}/cocinia-llama.Q4_K_M.gguf")
    for leftover in glob.glob(f"{OUT}/gguf*"):
        shutil.rmtree(leftover, ignore_errors=True)


def main():
    log(f"GPU: {torch.cuda.get_device_name(0)} · datos en {DATA}")
    model, tokenizer = FastLanguageModel.from_pretrained(
        BASE, max_seq_length=MAX_LEN, load_in_4bit=True
    )
    tokenizer.pad_token = tokenizer.pad_token or "<|finetune_right_pad_id|>"
    model = FastLanguageModel.get_peft_model(
        model,
        r=16,
        lora_alpha=32,
        lora_dropout=0,
        target_modules=[
            "q_proj",
            "k_proj",
            "v_proj",
            "o_proj",
            "gate_proj",
            "up_proj",
            "down_proj",
        ],
        use_gradient_checkpointing="unsloth",
        random_state=7,
    )
    test = load("test")[:EVAL_LIMIT]
    # LoRA recién creado no cambia nada: esta medición es la del modelo base
    metrics = {"base": evaluate(model, tokenizer, test, "base")}
    log(f"Base: {metrics['base']['overall']}")
    run = train(model, tokenizer, load("train"), load("validation"))
    metrics["finetuned"] = evaluate(model, tokenizer, test, "finetuned")
    log(f"Ajustado: {metrics['finetuned']['overall']}")
    metrics["training"] = {"base_model": BASE, "epochs": EPOCHS, "max_len": MAX_LEN, **run}
    with open(f"{OUT}/metrics.json", "w", encoding="utf-8") as handle:
        json.dump(metrics, handle, ensure_ascii=False, indent=2)
    plot_loss(run["log"])
    shutil.rmtree(f"{OUT}/checkpoints", ignore_errors=True)
    export_gguf(model, tokenizer)
    log("Listo: cocinia-llama.Q4_K_M.gguf, metrics.json y loss.png")


if __name__ == "__main__":
    main()
