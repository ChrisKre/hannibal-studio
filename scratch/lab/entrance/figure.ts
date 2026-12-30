/** A commander as a cut-out, 1024 x 1536, feet at the lower edge: crested helmet, cloak in the wind, spear. Black where the sun is stopped. */
export function figure(c: HTMLCanvasElement, t: number): void {
  const x = c.getContext("2d")!; x.setTransform(1, 0, 0, 1, 0, 0); x.clearRect(0, 0, c.width, c.height); x.fillStyle = x.strokeStyle = "#000"; x.lineJoin = x.lineCap = "round"; x.translate(520, 0);
  const w = (p: number, a: number) => a * Math.sin(t * 1.5 - p);
  const fill = (d: string) => x.fill(new Path2D(d));
  // Cloak: from both shoulders, blown to one side, its hem in folds.
  fill(`M -84 352 C -150 380 ${-178 + w(0, 6)} 520 ${-216 + w(0.4, 14)} 690 C ${-250 + w(0.9, 24)} 850 ${-330 + w(1.4, 34)} 990 ${-432 + w(2, 44)} 1086 C ${-392 + w(2.1, 40)} 1100 ${-366 + w(2.2, 38)} 1092 ${-344 + w(2.3, 36)} 1080 C ${-336 + w(2.4, 34)} 1112 ${-318 + w(2.5, 32)} 1138 ${-296 + w(2.6, 30)} 1156 C ${-270 + w(2.7, 28)} 1140 ${-252 + w(2.8, 25)} 1122 ${-236 + w(2.9, 23)} 1098 C ${-222 + w(3, 21)} 1130 ${-204 + w(3.1, 18)} 1158 ${-184 + w(3.2, 15)} 1176 C ${-150 + w(3.2, 10)} 1120 -112 1010 -80 880 L 40 700 L 70 352 Z`);
  // Far leg, set forward, and the near one that carries him; greaves widen at the calf.
  fill("M -72 860 C -84 960 -84 1040 -78 1110 C -96 1180 -96 1250 -78 1330 C -70 1390 -70 1430 -76 1470 C -96 1488 -118 1504 -122 1530 L -14 1530 C -20 1490 -26 1450 -24 1400 C -14 1320 -8 1240 -12 1160 C -10 1090 0 1000 14 900 Z");
  fill("M -6 860 C 14 960 34 1040 52 1110 C 48 1190 62 1260 88 1330 C 104 1390 112 1430 112 1470 C 108 1490 108 1510 110 1530 L 228 1530 C 226 1506 196 1494 164 1470 C 160 1420 156 1380 148 1330 C 152 1250 142 1180 120 1108 C 116 1030 106 950 92 860 Z");
  // Kilt of leather strips.
  fill("M -84 640 L -112 884 L -94 872 L -78 906 L -60 878 L -42 914 L -24 882 L -4 918 L 16 882 L 36 914 L 54 878 L 72 906 L 88 872 L 110 884 L 82 640 Z");
  // Breastplate: broad above, narrow at the waist.
  fill("M -40 344 C -92 348 -128 368 -134 412 C -128 470 -104 540 -90 660 L 88 660 C 102 540 126 470 132 412 C 126 368 92 348 40 344 Z");
  // Hand on the hip: upper arm, forearm, and daylight between them and the body.
  x.lineWidth = 46; x.beginPath(); x.moveTo(-118, 402); x.lineTo(-204, 540); x.stroke(); x.lineWidth = 38; x.beginPath(); x.moveTo(-204, 540); x.lineTo(-92, 638); x.stroke();
  // The other arm out to the spear.
  x.lineWidth = 46; x.beginPath(); x.moveTo(112, 402); x.lineTo(196, 520); x.stroke(); x.lineWidth = 36; x.beginPath(); x.moveTo(196, 520); x.lineTo(286, 424); x.stroke(); x.beginPath(); x.arc(292, 416, 25, 0, 7); x.fill();
  x.lineWidth = 13; x.beginPath(); x.moveTo(284, 1530); x.lineTo(296, 110); x.stroke(); fill("M 297 0 C 322 48 328 78 314 122 L 280 122 C 268 78 274 48 297 0 Z");
  // Neck and head looking to the spear: helmet with brow, nose, chin, neck guard; crest on a stalk behind.
  fill("M -36 270 L -42 326 C -52 342 -78 350 -100 366 L 100 366 C 78 350 52 342 40 326 L 34 270 Z");
  fill("M -56 214 C -58 164 -30 138 8 138 C 48 138 70 166 72 204 L 90 212 L 74 222 L 74 230 L 88 258 L 74 264 L 76 276 L 70 284 L 72 298 C 66 314 44 316 24 310 L -10 298 L -40 306 L -76 300 C -62 272 -56 244 -56 214 Z");
  fill(`M 64 132 C 40 76 -36 62 -84 112 C -118 150 ${-122 + w(1, 5)} 220 ${-140 + w(1.6, 10)} 300 C ${-110 + w(1.5, 7)} 276 -84 236 -70 190 C -50 170 -10 160 64 150 Z`);
}
