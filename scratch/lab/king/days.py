# Reads the day by day table of the itinerary (Kalhous, Reitinger, Skvrnak, Mertel, CC BY 4.0) -> /tmp/otto/days.json
# One repair: the crusade of January 1255 stands in July 1254 there, because seven rows say 1254 for the earliest and 1255 for the latest day.
import openpyxl,json,datetime
w=openpyxl.load_workbook('/tmp/otto/it.xlsx',read_only=True);loc={}
for r in w['lokalitat'].iter_rows(min_row=2,values_only=True):
    try: loc[r[1]]=(float(r[7]),float(r[8]))
    except Exception: pass
D=[[str(r[4])[:10],r[1] or False] for r in w['tagen'].iter_rows(min_row=2,values_only=True) if r[4]]
i={d:k for k,(d,_) in enumerate(D)};P=['Balga','Logvino',"Mel'nikovo",'Sewernaja Gora','Nisowje','Gwardeisk','Kaliningrad']
a=i['1254-07-26'];assert [x[1] for x in D[a:a+7]]==P
for k in range(7): D[a+k][1]=False
b=i['1255-01-21']
for k,p in enumerate(P): assert D[b+k][1] is False;D[b+k][1]=p
D.append(['1278-08-26','Jedenspeigen'])
json.dump(dict(loc=loc,days=D),open('/tmp/otto/days.json','w'))
n={}
for _,p in D: n[p]=n.get(p,0)+1
print(len(D),'days,',len(n)-1,'places, without a place',n[False],'Prague',n['Praha'],n['Praha']/len(D),sorted(n.items(),key=lambda x:-x[1])[:8])
