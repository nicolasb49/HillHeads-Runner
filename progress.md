Original prompt: Analysierre das Spiel und baue die Meanics und die Physiks deutlich besser. ich will, dass es sich so anfühlt wie Alto's Adventure. Man soll in der Lage sein Tricks zu machen um Zeit dazuzugewinnen und man soll Schwung aufbauen können um mehr Geschwindigkeit aufbauen zu können damit man bspw mehrere Hügel überspringen kann. Es soll auch quasi immer endlos bergab gehen damit es sich so anfühlt als würde man einen Berg runter fahren. Zudem soll man auch Coins sammeln können um Skins freizuschalten bzw. sein Snowboard oder seine Skills (bspw. die Drehgeschwindigkeit um mehr Saltos machen zu können) upgraden zu können. Arbeite zu jeder Zeit sauber mit Branches und kleinen Commits, Issues und PRs

#1 Existing descent changes separated into physics and rendering. Baseline 10/21 tests passing.

#2 22 tests pass. Replayed the first jump in Chromium with the skill client using --disable-gpu. Releasing at frame 55 cut the first jump short, frame 65 allows a double. Moved the hint closer to the transition.

#3 Ground rows, arcs and three coins per landed rotation. Chromium replay collected all five opening coins.
