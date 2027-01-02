# Roof coverage and stock lengths

The 3D renderer previously removed a strip at the front of every roof, including the front and interior views. The film now extends from the first to the last frame. Transparency provides visibility of the interior without omitting quoted roof cladding.

The quoted member sizes now drive the model, including the separate heavy-duty bottom-chord section. The inverse-V diagonal webs already priced in the estimator are drawn. New ground supports or unpriced curved-roof webs have not been inferred from the photographs.

GI and MS stock defaults to the catalogue's 6 m length. A configured stock length is respected. The cutting optimizer already accounted for whole bars, offcuts and overlength members. Its results now include the proposed segments and the minimum number of stock joints per member and for each group. Long rods and hoops in 3D are segmented and marked at indicative stock boundaries. These rings are visual markers, not a specified splice sleeve, connection length or structural support.

## Reference from the supplied Lumle sheets

Quantity item 9.4 lists seven bottom chords, each 8 m long, with a weight basis of 2.86 kg/m. That gives 56 m and 160.16 kg before procurement allowances. With 6 m stock, a procurement partition of 6 + 2 m needs seven member joints. The existing optimizer can allocate ten stock bars, or 60 m, by cutting multiple 2 m lengths from stock bars.

Prescribing a centre splice implies 4 + 4 m cuts instead. Fourteen 4 m pieces require fourteen 6 m bars, or 84 m purchased. This illustrates why joint location and cutting yield must agree. Neither example approves the corresponding splice arrangement.

The same photographed schedule separately lists arch members, verticals, diagonal bracing, clamps and other connectors. It also distinguishes the 24 × 8 m main footprint from a 28 × 12 m area including surrounding works. Those quantities are specific to its geometry. Missing fabrication drawings and joint details cannot be recovered from a quantity sheet alone, so the reference does not replace the current project's dimensions or load checks.

## Reports and review status

The Measurement Book, Engineering Estimate and Internal Rate Analysis include the cutting schedule. The Abstract of Cost carries the pending-joint count. The CAD/calculation ZIP includes a stock-cutting JSON file.

The structural report remains `REVIEW_REQUIRED` while overlength assemblies need connection design, even when its existing eight checks pass. The eave bolt/weld check assesses a different connection and does not verify member splices. No automatic sleeve length, weld size, connector capacity or connection cost has been assigned. The cost formulas and customer bill layout are unchanged.

General connection-design context is described in [Steel Construction Institute guidance on trusses](https://steelconstruction.info/topics/design/trusses/). This source explains connection considerations. It does not establish approval of the photographed greenhouse or a Nepal-specific design.
