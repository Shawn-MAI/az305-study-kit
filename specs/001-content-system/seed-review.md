# Seed question review (T036)

Each of the 20 seed questions was checked against the Microsoft Learn pages in its `refs` (fetched 2026-12-18). The correct answer and every wrong-option note were compared with the page; anything the page did not support was corrected, and the quotes below were copied exactly from the pages.

**What to do:** read each question in `content/questions/` (or in the app: `npm run dev`), check its answer and quotes below, and put **y** or **n** in the *Approved* column. Add a comment for any **n**. Only approved questions will be marked `verified: true` with today's date.

## infra-app-001

- **Skill:** Recommend a messaging architecture
- **Type / difficulty:** single / 2
- **Correct answer:** Azure Service Bus queues with sessions (Standard or Premium tier)
- **Changed during verification:** Answer names the Standard/Premium tier (Basic has no sessions). Notes c and d backed by the messaging comparison page.
- **Evidence:**
  - "Sessions provide concurrent demultiplexing of interleaved message streams while preserving and guaranteeing ordered delivery." ([source](https://learn.microsoft.com/azure/service-bus-messaging/message-sessions))
  - "Your solution needs to support automatic duplicate detection." ([source](https://learn.microsoft.com/azure/service-bus-messaging/service-bus-azure-and-service-bus-queues-compared-contrasted))
  - "Order processing, financial transactions, workflows" ([source](https://learn.microsoft.com/azure/service-bus-messaging/compare-messaging-services))
- **Approved (y/n):** 
- **Comment:** 

## infra-compute-001

- **Skill:** Recommend a container-based solution
- **Type / difficulty:** single / 2
- **Correct answer:** Azure Container Apps
- **Changed during verification:** Notes c and d reworded to match Learn; added App Service plans ref.
- **Evidence:**
  - "Azure Container Apps doesn't provide direct access to the underlying Kubernetes APIs." ([source](https://learn.microsoft.com/azure/container-apps/compare-options))
  - "KEDA supports scaling against a variety of metrics like HTTP requests, queue messages, CPU and memory load, and event sources like Azure Service Bus, Azure Event Hubs, Apache Kafka, and Redis." ([source](https://learn.microsoft.com/azure/container-apps/scale-app))
  - "You aren't billed usage charges if your container app scales to zero." ([source](https://learn.microsoft.com/azure/container-apps/scale-app))
- **Approved (y/n):** 
- **Comment:** 

## infra-compute-002

- **Skill:** Recommend a serverless-based solution
- **Type / difficulty:** single / 3
- **Correct answer:** Flex Consumption plan
- **Changed during verification:** Nothing; all claims supported as written.
- **Evidence:**
  - "Virtual network integration enables your serverless app to run in a virtual network." ([source](https://learn.microsoft.com/azure/azure-functions/flex-consumption-plan))
  - "At least one instance per plan must always be kept warm." ([source](https://learn.microsoft.com/azure/azure-functions/functions-scale))
- **Approved (y/n):** 
- **Comment:** 

## infra-compute-003

- **Skill:** Recommend a compute solution for batch processing
- **Type / difficulty:** single / 1
- **Correct answer:** Azure Batch
- **Changed during verification:** Nothing; all claims supported as written.
- **Evidence:**
  - "Azure Batch creates and manages a pool of compute nodes (virtual machines), installs the applications you want to run, and schedules jobs to run on the nodes." ([source](https://learn.microsoft.com/azure/batch/batch-technical-overview))
  - "Batch supports large-scale rendering workloads with rendering tools including Autodesk Maya, 3ds Max, Arnold, and V-Ray." ([source](https://learn.microsoft.com/azure/batch/batch-technical-overview))
- **Approved (y/n):** 
- **Comment:** 

## infra-migration-001

- **Skill:** Recommend a solution for migrating databases
- **Type / difficulty:** single / 2
- **Correct answer:** Azure SQL Managed Instance
- **Changed during verification:** Note b reworded: Learn lists cross-database queries and CLR as unsupported in SQL Database (not a blanket "no SQL Agent").
- **Evidence:**
  - "SQL Managed Instance enables existing SQL Server customers to lift and shift their on-premises applications to the cloud with minimal application and database changes." ([source](https://learn.microsoft.com/azure/azure-sql/managed-instance/sql-managed-instance-paas-overview))
- **Approved (y/n):** 
- **Comment:** 

## infra-network-001

- **Skill:** Recommend a load-balancing and routing solution
- **Type / difficulty:** single / 2
- **Correct answer:** Azure Front Door (Standard or Premium tier)
- **Changed during verification:** Answer names the Standard/Premium tier.
- **Evidence:**
  - "Azure Front Door is an application delivery network that provides global load balancing and site acceleration for web applications." ([source](https://learn.microsoft.com/azure/architecture/guide/technology-choices/load-balancing-overview))
  - "It provides Layer-7 capabilities for your application such as Secure Sockets Layer (SSL) offload, path-based routing, fast failover, and caching to improve performance and high availability." ([source](https://learn.microsoft.com/azure/architecture/guide/technology-choices/load-balancing-overview))
  - "Terminate SSL offload at the edge and use integrated certificate management." ([source](https://learn.microsoft.com/azure/frontdoor/front-door-overview))
- **Approved (y/n):** 
- **Comment:** 

## infra-network-002

- **Skill:** Recommend a connectivity solution that connects Azure resources to on-premises networks
- **Type / difficulty:** multi / 2
- **Correct answer:** An ExpressRoute circuit with private peering; A site-to-site VPN connection as a backup path
- **Changed during verification:** Learn does not recommend a VPN backup for latency-sensitive or bandwidth-heavy traffic: scenario now accepts reduced performance during an outage; removed the unsupported "cost-effective" claim.
- **Evidence:**
  - "Because ExpressRoute connections don't go over the public internet, they offer more reliability, faster speeds, consistent latencies, and higher security than typical connections over the internet." ([source](https://learn.microsoft.com/azure/expressroute/expressroute-introduction))
  - "Unlike geo-redundant ExpressRoute circuits, you can only use ExpressRoute and VPN disaster recovery combination in an active-passive setup." ([source](https://learn.microsoft.com/azure/expressroute/use-s2s-vpn-as-backup-for-expressroute-privatepeering))
- **Approved (y/n):** 
- **Comment:** 

## infra-network-003

- **Skill:** Recommend a solution to optimize network security
- **Type / difficulty:** single / 2
- **Correct answer:** A private endpoint for the storage account, with public network access denied in the storage firewall
- **Changed during verification:** A private endpoint does not block the public endpoint by itself: answer now includes denying public access in the storage firewall. Note b backed by the service endpoints page.
- **Evidence:**
  - "Network traffic between the clients on the virtual network and the storage account traverses over the virtual network and a private link on the Microsoft backbone network, eliminating exposure from the public internet." ([source](https://learn.microsoft.com/azure/storage/common/storage-private-endpoints))
  - "If you want to restrict access to your storage account through the private endpoint only, configure the storage firewall to deny or control access through the public endpoint." ([source](https://learn.microsoft.com/azure/storage/common/storage-private-endpoints))
  - "By default, Azure service resources secured to virtual networks aren't reachable from on-premises networks." ([source](https://learn.microsoft.com/azure/virtual-network/virtual-network-service-endpoints-overview))
- **Approved (y/n):** 
- **Comment:** 

## identity-auth-001

- **Skill:** Recommend a solution to manage secrets, certificates, and keys
- **Type / difficulty:** single / 1
- **Correct answer:** Use a managed identity for the web app and grant it access to the key vault
- **Changed during verification:** Explanation mentions the Key Vault role assignment; notes c and d reworded.
- **Evidence:**
  - "The Azure platform manages the identity, so you don't need to provision or rotate any secrets." ([source](https://learn.microsoft.com/azure/app-service/overview-managed-identity))
  - "With its managed identity, an app can get tokens for Azure resources that Microsoft Entra ID helps protect, such as Azure SQL Database, Azure Key Vault, and Azure Storage." ([source](https://learn.microsoft.com/azure/app-service/overview-managed-identity))
- **Approved (y/n):** 
- **Comment:** 

## identity-auth-002

- **Skill:** Recommend a solution for authorizing access to on-premises resources
- **Type / difficulty:** single / 2
- **Correct answer:** Microsoft Entra application proxy
- **Changed during verification:** Nothing; all claims supported as written.
- **Evidence:**
  - "Microsoft Entra application proxy provides secure remote access to on-premises web applications for remote users." ([source](https://learn.microsoft.com/entra/identity/app-proxy/overview-what-is-app-proxy))
  - "The connector uses only outbound connections, so you don't have to open inbound ports in internet-facing networks." ([source](https://learn.microsoft.com/entra/identity/app-proxy/overview-what-is-app-proxy))
- **Approved (y/n):** 
- **Comment:** 

## identity-governance-001

- **Skill:** Recommend a structure for management groups, subscriptions, and resource groups, and a strategy for resource tagging
- **Type / difficulty:** multi / 2
- **Correct answer:** Organize the subscriptions under management groups; Assign an Azure Policy definition that restricts allowed locations at the management group scope
- **Changed during verification:** Nothing; all claims supported as written.
- **Evidence:**
  - "For example, you can apply a policy to a management group that limits the regions available for virtual machine (VM) creation." ([source](https://learn.microsoft.com/azure/governance/management-groups/overview))
  - "Restricts the available locations for new resources. Its effect is used to enforce your geo-compliance requirements." ([source](https://learn.microsoft.com/azure/governance/policy/overview))
- **Approved (y/n):** 
- **Comment:** 

## identity-governance-002

- **Skill:** Recommend a solution for identity governance
- **Type / difficulty:** single / 2
- **Correct answer:** Microsoft Entra access reviews
- **Changed during verification:** "Sponsors" are not a documented reviewer type: scenario now uses group owners. Added licence note and the create-access-review page.
- **Evidence:**
  - "You can set up recurring access reviews of users at set frequencies such as weekly, monthly, quarterly or annually" ([source](https://learn.microsoft.com/entra/id-governance/access-reviews-overview))
  - "Select this checkbox if you want access of denied users to be removed automatically after the review duration ends." ([source](https://learn.microsoft.com/entra/id-governance/create-access-review))
- **Approved (y/n):** 
- **Comment:** 

## identity-monitoring-001

- **Skill:** Recommend a solution for routing logs
- **Type / difficulty:** multi / 1
- **Correct answer:** A Log Analytics workspace; An Azure Storage account
- **Changed during verification:** Note d reworded to the documented destination list; explanation says log queries and Standard storage.
- **Evidence:**
  - "Storage might be less expensive than other options and can be kept indefinitely." ([source](https://learn.microsoft.com/azure/azure-monitor/platform/diagnostic-settings))
  - "Stream data to external systems such as non-Microsoft security information and event management (SIEM) solutions" ([source](https://learn.microsoft.com/azure/azure-monitor/platform/diagnostic-settings))
- **Approved (y/n):** 
- **Comment:** 

## data-relational-001

- **Skill:** Recommend a solution for database scalability
- **Type / difficulty:** single / 2
- **Correct answer:** Hyperscale
- **Changed during verification:** Notes b and c give the documented 4 TB limit.
- **Evidence:**
  - "Fast database backups (based on file snapshots) regardless of size with no I/O impact on compute resources." ([source](https://learn.microsoft.com/azure/azure-sql/database/service-tier-hyperscale))
  - "Read scale-out strategies are easy, with up to 30 named replicas with independent configurable compute, plus built-in high-availability replicas and configurable geo-replicas around the globe." ([source](https://learn.microsoft.com/azure/azure-sql/database/service-tier-hyperscale))
- **Approved (y/n):** 
- **Comment:** 

## data-relational-002

- **Skill:** Recommend a database service tier and compute tier
- **Type / difficulty:** single / 1
- **Correct answer:** Serverless
- **Changed during verification:** Nothing; all claims supported as written.
- **Evidence:**
  - "The serverless compute tier also automatically pauses databases during inactive periods when only storage is billed and automatically resumes databases when activity returns." ([source](https://learn.microsoft.com/azure/azure-sql/database/serverless-tier-overview))
  - "Serverless is price-performance optimized for single databases with intermittent, unpredictable usage patterns that can afford some delay in compute warm-up after idle usage periods." ([source](https://learn.microsoft.com/azure/azure-sql/database/serverless-tier-overview))
- **Approved (y/n):** 
- **Comment:** 

## data-semi-001

- **Skill:** Recommend a solution for storing semi-structured data
- **Type / difficulty:** single / 2
- **Correct answer:** Azure Cosmos DB with multiple write regions
- **Changed during verification:** Scenario uses Learn's figures (under 10 ms, 99.999% read and write) instead of "single-digit ms" and "highest SLA"; dropped the high-availability page (it now serves a different article).
- **Evidence:**
  - "With its novel multi-region writes replication protocol, every region supports both writes and reads." ([source](https://learn.microsoft.com/azure/cosmos-db/distribute-data-globally))
  - "Azure Cosmos DB offers 99.999% read and write availability for multi-region databases." ([source](https://learn.microsoft.com/azure/cosmos-db/distribute-data-globally))
- **Approved (y/n):** 
- **Comment:** 

## data-unstructured-001

- **Skill:** Recommend a data storage solution to balance features, performance, and costs
- **Type / difficulty:** multi / 1
- **Correct answer:** A lifecycle management policy that moves blobs between access tiers by age; The archive access tier for blobs older than one year
- **Changed during verification:** Note c reworded: premium block blob accounts don't support tiering.
- **Evidence:**
  - "The archive tier is an offline tier for storing data that is rarely accessed. The archive access tier has the lowest storage cost." ([source](https://learn.microsoft.com/azure/storage/blobs/access-tiers-overview))
  - "Data in the archive tier can take up to 15 hours to rehydrate, depending on the priority you specify for the rehydration operation." ([source](https://learn.microsoft.com/azure/storage/blobs/access-tiers-overview))
- **Approved (y/n):** 
- **Comment:** 

## bcdr-backup-001

- **Skill:** Recommend a backup and recovery solution for unstructured data
- **Type / difficulty:** multi / 3
- **Correct answer:** Soft delete for blobs; Blob versioning; A locked immutability policy with time-based retention
- **Changed during verification:** Answer is a *locked* immutability policy (unlocked policies can be deleted). Note e backed by the redundancy page.
- **Evidence:**
  - "A deleted blob or blob version can be restored within the retention period." ([source](https://learn.microsoft.com/azure/storage/blobs/data-protection-overview))
  - "Every blob write operation creates a new version. When you delete a blob, the current version of the blob becomes a previous version." ([source](https://learn.microsoft.com/azure/storage/blobs/data-protection-overview))
  - "Immutable storage for blobs ensures that data can't be modified or deleted by any user, not even by users with account administrative privileges." ([source](https://learn.microsoft.com/azure/storage/blobs/immutable-storage-overview))
- **Approved (y/n):** 
- **Comment:** 

## bcdr-dr-001

- **Skill:** Recommend a recovery solution for Azure and hybrid workloads that meets recovery objectives
- **Type / difficulty:** single / 1
- **Correct answer:** Azure Site Recovery
- **Changed during verification:** Explanation uses the documented five-minute recovery points instead of an unstated RPO.
- **Evidence:**
  - "With disaster recovery setup, Azure VMs continuously replicate to a different target region." ([source](https://learn.microsoft.com/azure/site-recovery/azure-to-azure-architecture))
  - "Using recovery plans, you can customize and sequence the failover and recovery of multi-tier applications running on multiple VMs." ([source](https://learn.microsoft.com/azure/site-recovery/site-recovery-overview))
- **Approved (y/n):** 
- **Comment:** 

## bcdr-ha-001

- **Skill:** Recommend a high availability solution for relational data
- **Type / difficulty:** single / 3
- **Correct answer:** A failover group
- **Changed during verification:** Nothing; all claims supported as written.
- **Evidence:**
  - "Failover groups provide read-write and read-only listener endpoints that remain unchanged during geo-failovers." ([source](https://learn.microsoft.com/azure/azure-sql/database/failover-group-sql-db))
  - "After either failover or forced failover, the connection endpoint for the new primary changes because the new primary is now located on a different logical server." ([source](https://learn.microsoft.com/azure/azure-sql/database/active-geo-replication-overview))
- **Approved (y/n):** 
- **Comment:** 

## Demo check (T046)

Checked 2026-12-18 without a browser (browser tools were not available in this session):

| Check | Result |
|---|---|
| Page renders all 20 questions grouped by domain (server-side render of `App`) | ✅ 20 question cards |
| Answer hidden until "Show answer" (1 tap per question, SC-006) | ✅ by design: answer, notes and links render only after the toggle |
| Production preview serves the app and service worker | ✅ `index.html` and `sw.js` return 200 |
| Service worker precaches the whole app (FR-030) | ✅ `index.html`, JS bundle (with all content) and CSS are precached |
| Broken question makes `npm run build` fail with the validator's message (FR-031) | ✅ removed `explanation` from `bcdr-dr-001`: build exit 1, `SCHEMA explanation is required`; restored afterwards |
| No fixed widths; long text and URLs wrap | ✅ by code review (`break-words`, `break-all`, no fixed pixel widths) |

**Still to check by hand** (needs a browser):

1. `npm run dev`, then DevTools → responsive mode at **400 × 800**: no horizontal scroll on the question list; every answer can be revealed.
2. `npm run build && npm run preview`, open the URL once, then DevTools → Network → **Offline** and reload: the list still loads and answers reveal.
3. Temporarily break a question (e.g. delete its `explanation`), and with `npm run dev` running confirm the **error screen** lists the file, field and message and has no horizontal scroll at 400px. Undo the change.
