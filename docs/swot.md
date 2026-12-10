# SWOT analysis

| Strengths | Weaknesses |
|---|---|
| KBTU-focused catalog and visual identity. | Academic demo; no real payment processing or production hosting. |
| Product details, variants, reviews, pickup scheduling, and QR pickup flow. | No verified student account system; admin is a single configured demo account. |
| PostgreSQL-backed products, discounts, reviews, and pickup orders. | Search and BI operate only on the data available to the demo. |
| English and Russian interface. | No formal user testing or operational service guarantees. |

| Opportunities | Threats |
|---|---|
| Add verified student accounts, real inventory operations, and analytics after user testing. | Exposing local database/admin secrets or deploying without HTTPS and secure configuration. |
| Gather student feedback to improve products and pickup options. | Incorrect or stale inventory can cause failed orders. |
| Extend product catalog and campus pickup locations with university approval. | Existing university stores and broad marketplaces already serve adjacent needs. |

This SWOT is a project-team assessment, not an externally validated market study.
