from fastapi import UploadFile

from app.core.errors import DomainError

MAX_PHOTO_BYTES = 5 * 1024 * 1024
PHOTO_TYPES = ("image/jpeg", "image/png", "image/webp")


async def read_photo(file: UploadFile) -> bytes:
    if file.content_type not in PHOTO_TYPES:
        raise DomainError("unsupported_file", "Sube una foto JPEG, PNG o WebP")
    image = await file.read(MAX_PHOTO_BYTES + 1)
    if len(image) > MAX_PHOTO_BYTES:
        raise DomainError("file_too_large", "La foto supera 5 MB")
    return image
