from app.agent.stream import StepAccumulator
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
