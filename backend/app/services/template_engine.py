from typing import Any

from jinja2 import Environment, FileSystemLoader, select_autoescape

from app.models.codegen_models import CodePreviewResponse, GeneratedFile
from app.runtime_paths import templates_dir
from app.services import code_trace_service, pin_catalog_service, practice_service, validation_engine

TEMPLATES_DIR = templates_dir()

environment = Environment(
    loader=FileSystemLoader(TEMPLATES_DIR),
    autoescape=select_autoescape(default=False),
    trim_blocks=True,
    lstrip_blocks=True,
)


def _template_context(parameters: dict[str, Any]) -> dict[str, Any]:
    context = dict(parameters)
    adc_pin_number = parameters.get("adc_pin", parameters.get("pin"))
    pin = pin_catalog_service.find_by_gpio(adc_pin_number)
    if pin:
        context["adc_channel_macro"] = pin_catalog_service.get_adc_channel_macro(pin) or "ADC1_CHANNEL_0"
    return context


def _render_file(template_id: str, template_name: str, output_path: str, language: str, context: dict[str, Any]) -> GeneratedFile:
    template_path = f"{template_id}/{template_name}" if template_id else template_name
    template = environment.get_template(template_path)
    return GeneratedFile(path=output_path, language=language, content=template.render(**context).strip() + "\n")


def preview_code(practice_id: str, parameters: dict[str, Any]) -> CodePreviewResponse:
    practice = practice_service.get_practice(practice_id)
    validation = validation_engine.validate_practice(practice_id, parameters)

    if practice is None or not validation.can_generate:
        return CodePreviewResponse(practice_id=practice_id, validation=validation, files=[], trace=[])

    context = _template_context(validation.normalized_parameters)
    files = [
        _render_file(practice.template_id, "main.c.j2", "main/main.c", "c", context),
        _render_file(practice.template_id, "CMakeLists.txt.j2", "main/CMakeLists.txt", "cmake", context),
        _render_file(
            "",
            "project.CMakeLists.txt.j2",
            "CMakeLists.txt",
            "cmake",
            {"project_name": f"esp32_lab_{practice.id}"},
        ),
    ]
    trace = code_trace_service.build_trace(practice, validation.normalized_parameters)

    return CodePreviewResponse(practice_id=practice_id, validation=validation, files=files, trace=trace)
