import re
import unicodedata


SPANISH_STOPWORDS = {
    "a",
    "al",
    "aparece",
    "como",
    "configurado",
    "configure",
    "de",
    "del",
    "donde",
    "el",
    "en",
    "es",
    "esta",
    "este",
    "la",
    "las",
    "lo",
    "los",
    "me",
    "mi",
    "por",
    "que",
    "se",
    "un",
    "una",
    "y",
}


def normalize_text(value: str) -> str:
    decomposed = unicodedata.normalize("NFKD", value.lower())
    without_accents = "".join(character for character in decomposed if not unicodedata.combining(character))
    return re.sub(r"[^a-z0-9_%]+", " ", without_accents).strip()


def tokenize(value: str, *, remove_stopwords: bool = False) -> list[str]:
    tokens = normalize_text(value).split()
    if remove_stopwords:
        return [token for token in tokens if token not in SPANISH_STOPWORDS]
    return tokens


def contains_phrase(text: str, phrase: str) -> bool:
    normalized_text = f" {normalize_text(text)} "
    normalized_phrase = normalize_text(phrase)
    return bool(normalized_phrase) and f" {normalized_phrase} " in normalized_text


def lexical_phrase_match(text: str, phrase: str) -> bool:
    if contains_phrase(text, phrase):
        return True
    phrase_tokens = set(tokenize(phrase, remove_stopwords=True))
    if len(phrase_tokens) < 2:
        return False
    return phrase_tokens.issubset(set(tokenize(text, remove_stopwords=True)))
