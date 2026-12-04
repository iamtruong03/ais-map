from typing import Any, Literal
from pydantic import BaseModel, Field


class ActionRequest(BaseModel):
    action: Literal[
        "get_device_info",
        "get_screenshot",
        "tap",
        "swipe",
        "input_text",
        "launch_app",
        "terminate_app",
        "wait",
    ]
    parameters: dict[str, Any] = Field(default_factory=dict)


class TaskCreate(BaseModel):
    device_id: str = Field(min_length=1, max_length=128)
    action: Literal[
        "get_device_info",
        "get_screenshot",
        "tap",
        "swipe",
        "input_text",
        "launch_app",
        "terminate_app",
        "wait",
    ]
    parameters: dict[str, Any] = Field(default_factory=dict)
