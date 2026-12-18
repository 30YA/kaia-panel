# Category and Collection Management (03-A)

The approved local route locations are /categories and /collections. Route guard, Sidebar and Global Search share the existing read permissions. The manager fixture can manage both surfaces. Inventory staff and identities without a catalog read grant cannot access them. Each local service also checks the action permission.

## Model and lifecycle

A product belongs to one category and can be associated with multiple collections, as described in the [Storefront models](../backend-handoff/domain-models.md) and [draft Storefront OpenAPI](../backend-handoff/api/openapi.yaml). Categories are flat. The mock projects tees and hoodies and the nature, art and cosmos collections from the handoff fixtures. The twelve synthetic products seed the shared product snapshot. Membership counts now come from the current product records, including retained archived references. Membership counts are read-only and an unknown count must be shown as unknown. Existing records carry null timestamps where source dates are unavailable.

Category creation starts active and archive ends the lifecycle. Collection creation starts draft, with separate publication and archive commands. Publication requires valid name, slug, display order and a nonempty description. Archive is terminal and allowed only when the related count is confirmed zero. No product changes follow an archive. Slugs are unique per resource, including archived records. Active category and published collection slugs stay fixed pending D16. Draft collection slugs are editable. Immutable IDs and integer revisions are independent of slugs.

The image projection uses the shared media registry. Existing Storefront references preserve their alt text, and catalog operators can assign or detach assets from the row actions. Storefront binaries are absent in this repository; local raster previews are transient. Editorial lookbook, story and other storefront fields need a publication and asset contract. The local publish command changes only the synthetic Admin state.

## Local development and integration

Local services use the React Query provider with identity-specific list keys and effective search, status, sort and pagination parameters. Query and form feedback are guarded by the session cache generation. Both services use separate versioned sessionStorage keys. Data persists through refresh and navigation in the same tab, is shared by the synthetic staff accounts in that tab and resets on closing the tab or clearing the two catalog keys. Corrupt stored data surfaces a retriable error. It is not silently discarded. Production blocks the routes and local services.

Search matches the normalized Persian label or slug. The URL uses the existing grid keys and adds status. Search and filter changes reset to the first page. Lists use stable ordering and clamp invalid pages. The [Admin API draft](api/catalog-taxonomy.md) is the replacement contract to review before connecting the adapters to useAPI. No network endpoints are configured in this phase.
