# Frontend integration

Current server and client components use mock repositories, local projections and browser stores. The proposed endpoint boundary gives the independent backend authority while preserving the UI and URL contract.

```mermaid
flowchart LR
  subgraph Frontend
    RSC["Server Components and metadata"]
    Client["Forms, panels, and local UI state"]
    Adapter["Feature adapters and DTO runtime checks"]
    Gateway["Same-origin gateway or BFF"]
    RSC --> Adapter
    Client --> Gateway
    Gateway --> Adapter
  end
  Adapter --> Public["Public reads with cache validation"]
  Adapter --> Private["Private reads and writes with scoped credentials"]
  Public --> Backend["Independent KAIA backend"]
  Private --> Backend
  Backend --> Versions["Public content invalidation or revision keys"]
  Versions --> Adapter
```
