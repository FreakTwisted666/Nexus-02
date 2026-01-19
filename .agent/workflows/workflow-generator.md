---
description: create a workflow using mcp_brain-mcp_create_workflow
---

1.  **Create Workflow**
    -   Use the Brain MCP tool to scaffold a new workflow.
    -   `mcp_brain-mcp_workflow_create` arguments: 
        ```json
        {
            "category": "development",
            "name": "new-workflow",
            "description": "A new workflow for...",
            "directory": "c:/Users/Twisted/Desktop/Nexus-02", 
            "tags": ["workflow", "automation"],
            "customSteps": ["Step 1", "Step 2"]
        }
        ```
    -   *Note: Providing specific arguments in the prompt when calling this workflow is recommended to override these defaults.*
