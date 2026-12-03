from app.agent.core.stream import StepAccumulator
from tests.fakes.llm import text_step, tool_step


def test_joins_fragmented_tool_arguments():
    step = StepAccumulator()
    for chunk in tool_step("add_order_item", {"menu_item_id": "x", "quantity": 2}):
        step.add(chunk)
    [call] = step.tool_calls
    assert (call.id, call.name) == ("call-1", "add_order_item")
    assert call.arguments == '{"menu_item_id": "x", "quantity": 2}'
    assert step.assistant_message()["tool_calls"][0]["function"]["name"] == "add_order_item"


def test_collects_text_and_usage():
    step = StepAccumulator()
    for chunk in text_step("Hola", " mundo"):
        step.add(chunk)
    assert (step.text, step.tokens_in) == ("Hola mundo", 10)


def test_parallel_calls_with_the_same_index_stay_separate():
    from types import SimpleNamespace

    def chunk(call_id, name, args, index):
        function = SimpleNamespace(name=name, arguments=args)
        part = SimpleNamespace(index=index, id=call_id, function=function)
        delta = SimpleNamespace(content=None, tool_calls=[part])
        return SimpleNamespace(choices=[SimpleNamespace(delta=delta)], usage=None)

    step = StepAccumulator()
    step.add(chunk("a", "search_menu", '{"query":"lomo"}', 0))
    step.add(chunk("b", "search_menu", '{"query":"chicha"}', 0))
    step.add(chunk("c", "get_order", "{}", None))
    assert [(c.id, c.name, c.arguments) for c in step.tool_calls] == [
        ("a", "search_menu", '{"query":"lomo"}'),
        ("b", "search_menu", '{"query":"chicha"}'),
        ("c", "get_order", "{}"),
    ]


def test_gemini_thought_signature_goes_back_with_the_call():
    from types import SimpleNamespace

    extra = {"extra_content": {"google": {"thought_signature": "firma"}}}
    function = SimpleNamespace(name="search_menu", arguments="{}")
    part = SimpleNamespace(index=None, id="a", function=function, model_extra=extra)
    delta = SimpleNamespace(content=None, tool_calls=[part])
    step = StepAccumulator()
    step.add(SimpleNamespace(choices=[SimpleNamespace(delta=delta)], usage=None))
    [call] = step.assistant_message()["tool_calls"]
    assert call["extra_content"] == {"google": {"thought_signature": "firma"}}
