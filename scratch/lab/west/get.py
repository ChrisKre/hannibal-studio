import math,os,concurrent.futures as c,urllib.request,sys
Z=int(sys.argv[1]);lo0,la0,lo1,la1=map(float,sys.argv[2:6]);n=2**Z
X=lambda l:int((l+180)/360*n);Y=lambda a:int((1-math.asinh(math.tan(math.radians(a)))/math.pi)/2*n)
def g(p):
    f=f'ter/{Z}-{p[0]}-{p[1]}.png'
    if not os.path.exists(f):
        d=urllib.request.urlopen(f'https://s3.amazonaws.com/elevation-tiles-prod/terrarium/{Z}/{p[0]}/{p[1]}.png',timeout=60).read();open(f,'wb').write(d)
P=[(x,y) for x in range(X(lo0),X(lo1)+1) for y in range(Y(la1),Y(la0)+1)]
list(c.ThreadPoolExecutor(12).map(g,P));print(Z,len(P))
