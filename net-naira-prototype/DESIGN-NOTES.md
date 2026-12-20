# NET NAIRA design notes

## Reference patterns

The public product pages and available product materials informed these choices. Authenticated account screens were not accessed.

| Reference | Pattern applied |
| --- | --- |
| [Stripe](https://stripe.com/) | Clear headline, prominent action and a product preview alongside the introduction. |
| [Mercury](https://mercury.com/) | Structured navigation and restrained cards for key figures and activity. |
| [Revolut](https://www.revolut.com/) | Compact account summaries and a chronological activity view. |
| [Moniepoint](https://moniepoint.com/ng/business/business-account) | Mobile-oriented access and straightforward language suited to Nigerian users. |
| [StockTrak](https://www.stocktrak.com/stock-market-simulations/) | Practice activity, scenario decisions and visible progress. |
| [Cashy](https://www.cashygame.com/) | Interactive learning with immediate feedback. |
| [Wekeza](https://www.wekeza.com/how-it-works/) | Financial education presented through understandable steps. |

## Visual system

Deep navy (#101827), violet (#8065DB), warm off-white surfaces and dark text establish the NET NAIRA identity. Rounded panels, spacious typography and concise labels support scanning. Status text accompanies colour. The custom mark and interface avoid bank logos and payment receipt designs.

## Prototype scope

Open index.html in a browser. The prototype runs locally and stores a display name and scenario progress in browser storage. Admin preview is deliberately accessible for demonstration. There is no authentication server, payment processing, deployment or shared database. Production implementation requires the specified server-side authentication, access controls, consent records and audit logging.
