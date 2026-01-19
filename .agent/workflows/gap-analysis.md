---
description: Analyze the gap between the codebase and the specifications (PRD, SPEC, etc.)
---

1.  **Context Loading**
    -   Read the high-level project context.
    -   `view_file` arguments: `["c:/Users/Twisted/Desktop/Nexus-02/SPEC.md", "c:/Users/Twisted/Desktop/Nexus-02/GEMINI.md", "c:/Users/Twisted/Desktop/Nexus-02/docs/standards.md"]`
    -   Read module-specific specifications.
    -   `view_file` arguments: `["c:/Users/Twisted/Desktop/Nexus-02/ai/SPEC.md", "c:/Users/Twisted/Desktop/Nexus-02/apps/manager/SPEC.md", "c:/Users/Twisted/Desktop/Nexus-02/apps/driver/SPEC.md", "c:/Users/Twisted/Desktop/Nexus-02/convex/SPEC.md"]`

2.  **Codebase Deep Dive**
    -   Analyze the current architecture to understand the high-level structure.
    -   `mcp_brain-mcp_analyze_architecture` arguments: `{"directory": "c:/Users/Twisted/Desktop/Nexus-02", "format": "text"}`
    -   Recall previous architectural decisions to understand the "why" behind the code.
    -   `mcp_brain-mcp_agentos_memory` arguments: `{"action": "recall", "directory": "c:/Users/Twisted/Desktop/Nexus-02", "key": "architectural_decisions"}`
    -   Generate a context package of the current codebase state to have a comprehensive view.
    -   `mcp_brain-mcp_generate_context` arguments: `{"paths": ["c:/Users/Twisted/Desktop/Nexus-02/convex/**/*.ts", "c:/Users/Twisted/Desktop/Nexus-02/apps/**/*.tsx"], "template": "structured"}`
    -   (Optional) Search for specific implementations if you suspect missing features based on the SPECs.
    -   `mcp_brain-mcp_search_code` arguments: `{"directory": "c:/Users/Twisted/Desktop/Nexus-02", "query": "TODO|FIXME|implementation_missing"}`

3.  **Analysis & Report**
    -   Compare the loaded SPECs against the findings from the codebase deep dive.
    -   Identify missing features, architectural deviations, and code quality issues.
    -   create and write a comprehensive report to `GAP_ANALYSIS_REPORT.md` artifact.
    -   `write_to_file` arguments: `{"TargetFile": "c:/Users/Twisted/Desktop/Nexus-02/GAP_ANALYSIS_REPORT.md", "Overwrite": true, "IsArtifact": true, ...}`
