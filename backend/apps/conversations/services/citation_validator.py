
import re


def validate_citations(answer, retrieved_chunks):
    valid_numbers = set(
        range(1, len(retrieved_chunks) + 1)
    )

    pattern = r"[\[【]\s*Source\s*(\d+)\s*[\]】]"

    cited_numbers = {
        int(number)
        for number in re.findall(
            pattern,
            answer,
            flags=re.IGNORECASE
        )
    }

    invalid = cited_numbers - valid_numbers

    missing_citations = (
        len(retrieved_chunks) > 0
        and len(cited_numbers & valid_numbers) == 0
    )

    return {
        "valid": (
            len(invalid) == 0
            and not missing_citations
        ),
        "invalid_citations": sorted(invalid),
        "cited_sources": sorted(
            cited_numbers & valid_numbers
        ),
        "missing_citations": missing_citations,
    }
