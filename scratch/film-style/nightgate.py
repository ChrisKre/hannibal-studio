# still: the gate at night with the one yellow sign
from take2 import *
sign(P,'Rüterberg',T(2.9,-1.3,0)@R('Z',8)); area((4.6,-5,3.4),(2.9,-1.3,1.7),.4,60,(1,.9,.7)); st(1.6)
render('/tmp/w/o/nb-gate.png',1344,756,28,exposure=.45,look='AgX - Medium High Contrast'); add('/tmp/w/o/nb-gate.png',1.6,'/tmp/w/o/nt-gate.jpg')
