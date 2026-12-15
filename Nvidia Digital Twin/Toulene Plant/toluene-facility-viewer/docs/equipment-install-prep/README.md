# Equipment installation prep

The viewer starts the documented equipment on a proposed `INSTALL-PREP` pad. Enable placement mode and drag an asset to its target zone. Each moved position is saved in this browser; the label changes to “Moved · proposed install position.” This is a placement workflow only: it does not mark equipment as installed or surveyed. Resetting the environment layout returns the assets to the prep pad.

The staging pad is a schematic 20 x 8 m area at relative coordinates (-27, -5). Its size and location are proposed, not taken from a survey or equipment manual.

| Asset | Target zone | Source-backed data shown in the viewer |
| --- | --- | --- |
| Voltera Alta (`PLC-ALTA-001`) | `Z-ECAD-010` | Approximate machine envelope 0.659 x 0.665 x 0.490 m, from `Alta+Technical+Specifications.pdf`. The specification also lists an approximately 31 kg machine, a 260 x 385 mm bed, and 100-240 VAC input. Service clearances and installed electrical configuration are not confirmed. |
| Vianord EVO 5 IP (`EXTRUDE-001`) | `EXTRUDE` | Washout unit: 2.69 x 2.20 x 1.15 m; exit table: 2.59 x 2.20 x 1.15 m, from `001_PI EVO 5 IP ENG 11_12_2020.pdf`. The viewer places the modules in-line, totaling 5.28 m by 2.20 m. The 7.28 x 5.20 m shaded envelope is derived by adding the manual's 1 m side and 1.5 m front/rear clearances in that orientation; it is not a supplier-stated overall dimension. |
| FANUC CRX-20iA/L (`ROBOT-CRX-20IAL-001`) | `Z-PROD-030` | 20 kg payload and 1.418 m maximum reach, from `Website_2025_CRXBrochure.pdf`. The ring shows the reach radius only. The robot base and arm are not dimensioned because the brochure does not provide a verified base footprint or link geometry. |

The EVO 5 E and BP D manuals describe different configurations; they are not combined with the selected IP configuration. The IP manual lists 7.5 kW and either 400 VAC / 12 A or a customized 230 VAC / 21 A supply. Confirm the machine's actual electrical option, installation orientation, clearances, and utility connections before installation. The viewer does not model these connections.

All coordinates and positions are relative scene coordinates, not surveyed or construction-ready values. Confirm actual equipment inventory, floor conditions, and manufacturer installation requirements before using this layout for procurement or construction.
