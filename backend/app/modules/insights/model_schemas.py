from pydantic import BaseModel


class ProviderInfo(BaseModel):
    name: str
    model: str


class DatasetInfo(BaseModel):
    train: int
    validation: int
    test: int
    own: int
    external: int
    external_source: str


class LossRange(BaseModel):
    first: float
    last: float


class LossPoint(BaseModel):
    step: int
    train: float
    validation: float | None


class OfflineScore(BaseModel):
    n: int
    decision: float
    tool: float
    args_exact: float


class OfflineEval(BaseModel):
    base: OfflineScore
    tuned: OfflineScore


class ScenarioScore(BaseModel):
    key: str
    label: str
    train_examples: int
    base_tool: float | None
    tuned_tool: float | None


class AgentEval(BaseModel):
    model: str
    passed: int
    total: int
    p50_s: float


class FineTunedCard(BaseModel):
    name: str
    base_model: str
    method: str
    hardware: str
    epochs: float
    steps: int
    runtime_minutes: int
    quantization: str
    dataset: DatasetInfo
    loss: LossRange
    curve: list[LossPoint]
    offline: OfflineEval
    scenarios: list[ScenarioScore]
    agent_eval: list[AgentEval]


class ModelOverview(BaseModel):
    providers: list[ProviderInfo]
    fine_tuned: FineTunedCard
