import pytest

from app.agent.rag.step1_chunk_documents import chunk_text, extract_text
from app.agent.rag.step1_chunk_menu import refresh_menu_item
from app.core.errors import DomainError
from app.modules.knowledge import service
from tests.fakes.data import LOMO, OTHER_RESTAURANT, RESTAURANT, demo_db


def make_pdf(text: str) -> bytes:
    stream = f"BT /F1 12 Tf 10 50 Td ({text}) Tj ET".encode()
    objects = [
        b"<</Type/Catalog/Pages 2 0 R>>",
        b"<</Type/Pages/Kids[3 0 R]/Count 1>>",
        b"<</Type/Page/Parent 2 0 R/MediaBox[0 0 300 100]/Contents 4 0 R"
        b"/Resources<</Font<</F1 5 0 R>>>>>>",
        b"<</Length %d>>stream\n%s\nendstream" % (len(stream), stream),
        b"<</Type/Font/Subtype/Type1/BaseFont/Helvetica>>",
    ]
    out, offsets = bytearray(b"%PDF-1.4\n"), []
    for number, body in enumerate(objects, start=1):
        offsets.append(len(out))
        out += b"%d 0 obj\n%s\nendobj\n" % (number, body)
    xref = len(out)
    out += b"xref\n0 %d\n0000000000 65535 f \n" % (len(objects) + 1)
    out += b"".join(b"%010d 00000 n \n" % offset for offset in offsets)
    out += b"trailer<</Size %d/Root 1 0 R>>\nstartxref\n%d\n%%%%EOF" % (len(objects) + 1, xref)
    return bytes(out)


def test_short_text_is_one_chunk_and_long_text_overlaps():
    assert chunk_text("Aceptamos Yape y Plin") == ["Aceptamos Yape y Plin"]
    words = [f"p{i}" for i in range(700)]
    chunks = chunk_text(" ".join(words), size=300, overlap=40)
    assert len(chunks) == 3
    assert chunks[1].split()[0] == "p260"


def test_extracts_text_from_pdf_and_plain_files():
    assert "Aceptamos Yape" in extract_text("pagos.pdf", make_pdf("Aceptamos Yape"))
    assert extract_text("faq.md", b"Mascotas en terraza") == "Mascotas en terraza"


def test_broken_pdf_is_a_clear_error():
    with pytest.raises(DomainError) as exc:
        extract_text("roto.pdf", b"%PDF-1.4 basura")
    assert exc.value.code == "invalid_file"


def test_documents_are_listed_with_embedding_status_and_deleted_by_restaurant():
    db = demo_db()
    assert service.add_document(db, RESTAURANT, "faq", "Pagos", "Aceptamos Yape") == 1
    listing = service.list_chunks(db, RESTAURANT)
    assert listing["total"] == 1 and listing["embedded"] == 0
    chunk = listing["chunks"][0]
    assert chunk["content"] == "Pagos: Aceptamos Yape" and chunk["embedded"] is False
    with pytest.raises(DomainError):
        service.delete_chunk(db, OTHER_RESTAURANT, chunk["id"])
    service.delete_chunk(db, RESTAURANT, chunk["id"])
    assert service.list_chunks(db, RESTAURANT)["total"] == 0


def test_refresh_menu_item_replaces_only_that_dish():
    db = demo_db()
    refresh_menu_item(db, RESTAURANT, LOMO)
    db.rows("menu_items")[0]["price"] = 45.0
    refresh_menu_item(db, RESTAURANT, LOMO)
    chunks = [c for c in db.rows("knowledge_chunks") if c["metadata"]["menu_item_id"] == LOMO]
    assert len(chunks) == 1 and "S/ 45.00" in chunks[0]["content"]
    db.rows("menu_items").pop(0)
    refresh_menu_item(db, RESTAURANT, LOMO)
    assert db.rows("knowledge_chunks") == []
