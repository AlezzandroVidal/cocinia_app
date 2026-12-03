from functools import lru_cache
from pathlib import Path

from app.agent.llm.client import build_providers
from app.core.config import Settings
from app.modules.insights.model_schemas import FineTunedCard, ModelOverview, ProviderInfo

# Generada con `make model-card` a partir de las métricas del entrenamiento en Kaggle
CARD = Path(__file__).resolve().parents[2] / "agent" / "llm" / "model_card.json"


@lru_cache
def fine_tuned_card() -> FineTunedCard:
    return FineTunedCard.model_validate_json(CARD.read_text())


def overview(settings: Settings) -> ModelOverview:
    providers = [ProviderInfo(name=p.name, model=p.model) for p in build_providers(settings)]
    return ModelOverview(providers=providers, fine_tuned=fine_tuned_card())
