"""Validate the KAIA OpenAPI document and its synthetic examples."""

import json
from pathlib import Path

import yaml
from jsonschema import Draft202012Validator, FormatChecker
from openapi_spec_validator import OpenAPIV31SpecValidator, validate


PACKAGE = Path(__file__).resolve().parents[2]


def resolve_pointer(document, pointer):
    if not pointer.startswith("#/"):
        raise ValueError(f"Portable contract requires local references: {pointer}")
    target = document
    for part in pointer[2:].split("/"):
        target = target[part.replace("~1", "/").replace("~0", "~")]
    return target


def check_references(document, node):
    if isinstance(node, dict):
        count = 0
        if "$ref" in node:
            resolve_pointer(document, node["$ref"])
            count = 1
        return count + sum(check_references(document, value) for value in node.values())
    if isinstance(node, list):
        return sum(check_references(document, value) for value in node)
    return 0


class ExampleChecks:
    def __init__(self, document):
        self.document = document
        self.count = 0
        self.format_checker = FormatChecker()

    def check(self, instance, schema, location):
        # The local components remain in scope when validating an extracted schema.
        wrapper = {"components": self.document["components"], "allOf": [schema]}
        validator = Draft202012Validator(wrapper, format_checker=self.format_checker)
        errors = list(validator.iter_errors(instance))
        if errors:
            error = errors[0]
            raise ValueError(f"{location}: {error.json_path}: {error.message}")
        self.count += 1

    def media(self, media, location):
        if "example" in media:
            self.check(media["example"], media["schema"], location)
        for name, example in media.get("examples", {}).items():
            self.check(example["value"], media["schema"], f"{location} / {name}")

    def operation(self, method, path, operation, example):
        name = operation["operationId"]
        request = example["request"]
        if method.upper() != request["method"] or path != request["path"]:
            raise ValueError(f"{name}: example points to a different method or path")

        groups = {"path": "pathParameters", "query": "query", "header": "headers"}
        for parameter in operation.get("parameters", []):
            parameter_name = parameter["name"]
            values = request.get(groups[parameter["in"]], {})
            if parameter_name in values:
                self.check(values[parameter_name], parameter["schema"], f"{name} / {parameter_name}")
            elif parameter.get("required"):
                raise ValueError(f"{name}: missing required example parameter {parameter_name}")
            if "example" in parameter:
                self.check(parameter["example"], parameter["schema"], f"{name} / {parameter_name} / inline")

        if "requestBody" in operation:
            body = operation["requestBody"]["content"]["application/json"]
            self.check(request["body"], body["schema"], f"{name} / request")
            self.media(body, f"{name} / inline request")
        elif "body" in request:
            raise ValueError(f"{name}: unexpected request body example")

        def response_for(code):
            response = operation["responses"][str(code)]
            if "$ref" in response:
                return resolve_pointer(self.document, response["$ref"])
            return response

        samples = [example["response"], *example.get("alternativeResponses", []), *example["errors"]]
        for sample in samples:
            response = response_for(sample["status"])
            content = response.get("content", {})
            if "body" in sample:
                schema = content["application/json"]["schema"]
                self.check(sample["body"], schema, f"{name} / response {sample['status']}")
            elif content:
                raise ValueError(f"{name}: missing body for response {sample['status']}")

        for code in operation["responses"]:
            for media in response_for(code).get("content", {}).values():
                self.media(media, f"{name} / inline response {code}")


def main():
    api = PACKAGE / "api"
    document = yaml.safe_load((api / "openapi.yaml").read_text(encoding="utf-8"))
    examples = json.loads((api / "api-examples.json").read_text(encoding="utf-8"))["operations"]
    validate(document, cls=OpenAPIV31SpecValidator)
    reference_count = check_references(document, document)
    schemas = document["components"]["schemas"]
    for schema in schemas.values():
        Draft202012Validator.check_schema(schema)

    checks = ExampleChecks(document)
    for name, response in document["components"]["responses"].items():
        checks.media(response["content"]["application/json"], name)
    operation_count = 0
    for path, methods in document["paths"].items():
        for method, operation in methods.items():
            name = operation["operationId"]
            checks.operation(method, path, operation, examples.pop(name))
            operation_count += 1
    if examples:
        raise ValueError(f"Examples without operations: {', '.join(examples)}")
    print(
        f"Validated {len(document['paths'])} paths, {operation_count} operations, "
        f"{len(schemas)} reusable schemas, {reference_count} local references "
        f"and {checks.count} example schema checks."
    )


if __name__ == "__main__":
    main()
