little 1
// Lighthouse Island | Detailed
seed 1321
view 10 5.6 15 0 2.36 0
sky #3697cc #ffefce
sun -4 7 5
water 0 #137e90

mat wall #fff1cc matte
mat stripe #d74832 matte
mat tile #aa3a23 wood
mat trim #153946 metal
mat glass #286776 metal
mat brass #ffb344 metal
mat lamp #ffe294 glow
mat oak #a95930 wood
mat cliff #736967 rock
mat pale #baa58a rock
mat sod #96aa43 leaf
mat pine #195645 leaf
mat moss #39824c leaf
mat sail #fff7dc matte

def cypress
 rod trunk oak .12 .085 .57
 orb leaf pine .29 1.05 .29 at 0 1.22 0
 orb crown moss .246 .76 .24 at -.03 1.55 .02
end
def casement
 box pane glass .47 .53 .04
 row shutters 2 .68 0 0 at -.34 0 0
  box wing pine .18 .55 .06
  row vents 5 0 .09 0 at 0 -.18 .04 near 19
   box slat trim .15 .035 .035 rot 22 0 0
  end
 end
 row bars 3 .235 0 0 at -.235 0 .03
  box upright sail .032 .55 .04
 end
 row rails 3 0 .26 0 at 0 -.26 .03
  box rail sail .52 .035 .04
 end
 box sill oak .6 .085 .18 at 0 -.32 .05
 row pot 7 .075 0 0 at -.23 -.22 .11
  orb bush moss .06 .065~.088 .07
  orb flower stripe .042 .04 .04 at 0 .06~.105 .028
 end
end
def cottage
 box house wall 2 1.26 1.57 at 0 .63 0
 box stone cliff 2.05 .15 1.61 at 0 .07 0
 ring ends 2 .785
  tri gable wall -1 1.26 0 1 1.26 0 0 2 0
  orb eye glass .142 .142 .03 at 0 1.54 0
  hoop rim trim .15 .027 at 0 1.54 .02 rot 90 0 0
  box eave tile 1.49 .13 1.99 at .59 1.6 -.785 rot 0 0 -36
  row roof 13 0 0 .159 at 0 2.11 -1.74
   rod pan stripe .079 .079 1.48 rot 0 0 -126
  end
  row verge 2 1.2 0 0
   box fascia trim 1.51 .094 .06 at -.6 1.57 .227 rot 0 0 36:-72
  end
  box post trim .06 1.25 .06 at .98 .64 0
  use side casement at 1 .75 -.74 rot 0 90 0
 end
 rod ridge tile .104 .104 2.1 at 0 2.13 -1.05 rot 90 0 0
 box chimney wall .27 1 .26 at .58 1.79 -.37
 box cap tile .36 .1 .35 at .58 2.29 -.37
 rod flue trim .095 .08 .17 at .58 2.34 -.37
 box frame trim .56 .99 .08 at .39 .535 .8
 box door pine .45 .86 .06 at .39 .54 .84
 box light glass .28 .25 .03 at .39 .76 .88
 box bar sail .021 .25 .02 at .39 .76 .9
 box rail sail .28 .021 .02 at .39 .76 .9
 row panels 2 .18 0 0
  box inlay trim .137 .31 .025 at .3 .35 .875
 end
 orb knob brass .04 .04 .04 at .55 .51 .89
 row canopy 7 .1 0 0 at .09 1.08 .95
  box panel sail .1 .052 .48 rot 19 0 0
 end
 row accent 4 .2 0 0 at .09 1.09 .95
  box panel stripe .099 .066 .49 rot 19 0 0
 end
 box step pale .73 .14 .39 at .39 .072 .94
 use window casement at -.47 .78 .8
end

def post
 rod pile oak .091 .084 1.03
 rod band trim .088 .088 .09 at 0 .83 0
 rod cap wall .09 .089 .10 at 0 1 0
 row lash 3 0 .033 0 near 20
  hoop coil pale .093 .019 at 0 .93 0
 end
end
def skiff
 group keel scale .1 .1 .1
  row side 2 0 0 0
   tri a sail 0 3 -14 -4:8 1 -2 0 2 -14
   tri b sail 0 2 -14 -4:8 1 -2 -4:8 0 -2
   tri c sail -4:8 1 -2 -3:6 2 11 -3:6 1 11
   tri d sail -4:8 1 -2 -4:8 0 -2 -3:6 1 11
   tri e stripe 0 2 -14 -4:8 0 -2 0 -3 -11
   tri f stripe 0 -3 -11 -4:8 0 -2 -3:6 -3 -2
   tri g stripe -4:8 0 -2 -3:6 1 11 -2:4 -3 9
   tri h stripe -4:8 0 -2 -3:6 -3 -2 -2:4 -3 9
   rod guy trim .075 .075 18.44 at -4:8 1 -2 rot 3.18 0 -12.53:25.06
  end
  tri u tile 0 -3 -11 -3 -3 -2 3 -3 -2
  tri v tile -3 -3 -2 3 -3 -2 2 -3 9
  tri w tile -3 -3 -2 -2 -3 9 2 -3 9
  tri fore oak 0 3 -14 -4 1 -2 4 1 -2
  tri walk oak -4 1 -2 4 1 -2 3 2 11
  tri aft oak -4 1 -2 -3 2 11 3 2 11
  tri i stripe -3 1 11 3 1 11 2 -3 9
  tri j stripe -3 1 11 -2 -3 9 2 -3 9
  box stern sail 6 1 .2 at 0 1.5 11
  box cabin sail 5 2.8 6 at 0 2.4 1
  row ports 3 0 0 1.7
   box pane glass 5.1 1.1 1.32 at 0 2.65 -.7
  end
  box roof oak 5.5 .4 6.5 at 0 4 1
  hoop ring stripe 1 .34 at 0 1.92 7
  box door trim 2 2 .15 at 0 2.48 4
  box tiller oak .4 4 1 at 0 0 11.3
  orb cap brass .31 .31 .31 at 0 24 -1
  rod mast oak .4 .23 23 at 0 1 -1
  rod boom oak .18 .18 10.4 at 0 5 -1 rot 90 0 0
  rod stay trim .09 .09 24 at 0 3 -14 rot 33 0 0
  rod back trim .08 .08 25 at 0 2 11 rot -29 0 0
  tri main sail 0 23 -1 0 5 -1 1 5 1
  tri m1 sail 0 23 -1 1 5 1 1.4 5 3.7
  tri m2 sail 0 23 -1 1.4 5 3.7 1 5 6.6
  tri m3 sail 0 23 -1 1 5 6.6 0 5 9.3
  tri jib #ffb234 0 21 -2.3 0 4 -13.36 1.2 4 -10
  tri j1 #ffb234 0 21 -2.3 1.2 4 -10 1.6 4 -7
  tri j2 #ffb234 0 21 -2.3 1.6 4 -7 1 4.4 -4
  tri j3 #ffb234 0 21 -2.3 1 4.4 -4 0 5 -2
  tri pennant stripe 0 24 -1 0 22 -1 -.7 23 5
 end
end

def gull
 tri a sail 0 0 0 -.51 .19 -.04 -.22 -.02 .19
 tri b sail 0 0 0 .51 .19 -.04 .22 -.02 .19
 orb body sail .062 .05 .18
end

ring horizon 42 48
 orb isle #7ca7a9 3~10 1~6 3~7 at 0 -1 0
end
ring middle 16 30
 rod ridge #568f92 1.3~4 .55~1.2 .8~3.8 at 0 -.4 0
end
group island
 rod base cliff 3.96 3.37 1.42 at 0 -.48 0
 rod meadow sod 3.42 3.23 .25 at 0 .88 0
 ring cliffs 33 3.32
  rod basalt cliff .44~.78 .25~.52 .62~1.48 at 0 -.39 0 rot -12~6 0 0
  orb boulder pale .22~.49 .31~.61 .26~.52 at 0 .01 .67
  orb weed moss .26~.54 .12~.39 .22~.46 at 0 .9 -.06
 end
 ring ledge 21 4.4
  orb pool cliff .27~.68 .13~.45 .29~.51 at 0 -.11 0
 end
 ring rocks 93 4.31 near 34
  orb stone pale .06~.22 .08~.26 .12~.38 at 0 -.035 -.44~.55
 end
 use west cottage at -1.43 1.12 1.17 rot 0 19 0 scale .91 .91 .91
 use east cottage at 1.48 1.12 -.29 rot 0 56 0 scale .84 .84 .84
 use left cypress at -2.63 1.08 .49 scale 1 1.35 1
 use right cypress at 2.53 1.08 -.88
 row grove 5 .82 0 -.1 at -1.9 1.08 -1.64
  use tree cypress scale 1 .78~1.45 1
 end
 row path 6 .3 0 .1 at -.47 1.13 2.23
  box slab pale .275 .05 .53 rot 0 -18 0
 end
 scatter flowers 72 2 1.07 at .59 1.11 1.53 near 27
  rod stem moss .009 .007 .115
  orb bloom #ffbf25 .036 .036 .036 at 0 .125 0
  ring corona 5 .045 at 0 .122 0 near 21
   orb petal sail .028 .015 .038 rot -17 0 0
  end
 end
end

edit island/cliffs[2]/weed hide

group beacon at -.47 1.1 -.53
 rod base pale 1.16 1.03 .45
 rod low wall 1.02 .84 1.7 at 0 .44 0
 rod red stripe .844 .73 1.12 at 0 2.13 0
 rod high wall .734 .621 1.14 at 0 3.24 0
 hoop belt wall .85 .035 at 0 2.13 0
 group access rot 0 121 0 near 26
  group ladder at 0 .38 1.11 rot -6 0 0
   row rails 2 .245 0 0
    rod side trim .02 .02 4.06 at -.122 0 0
   end
   row rungs 17 0 .232 0
    box step trim .27 .026 .028 at 0 .14 0
   end
  end
 end
 rod gallery trim .67 1.04 .22 at 0 4.37 0
 ring braces 12 .64 at 0 4.02 0 near 35
  rod knee trim .048 .039 .68 rot 32 0 0
 end
 rod walk wall 1.05 1.05 .112 at 0 4.583 0
 hoop rim trim .99 .026 at 0 5.074 0
 hoop bar trim .99 .014 at 0 4.87 0 near 27
 ring rail 22 .99 at 0 4.67 0
  rod pillar trim .019 .019 .42
 end
 rod frame trim .61 .61 .14 at 0 4.69 0
 ring lantern 8 .54 at 0 4.68 0
  rod stud trim .039 .039 .87
 end
 hoop band brass .55 .017 at 0 5.34 0
 orb light lamp .433 .407 .433 at 0 5.14 0
 group lens at 0 5.16 0 spin 0 45 0
  orb flare lamp .19 .18 .102 at 0 0 .57
  box plate brass .44 .48 .07 at 0 0 -.37
 end
 rod eave trim .772 .79 .119 at 0 5.53 0
 rod hat stripe .852 .128 .59 at 0 5.64 0
 ring ribs 12 .847 at 0 5.65 0 near 28
  rod rib tile .018 .013 .92 rot -51 0 0
 end
 rod vent trim .15 .12 .13 at 0 6.21 0
 rod needle brass .053 .018 .53 at 0 6.21 0
 orb bead brass .078 .078 .078 at 0 6.74 0
 tri flag stripe 0 6.68 0 0 6.39 0 .8 6.64 0 rot 0 31 0
 box door trim .48 1.2 .185 at 0 .91 .96
 box hood tile .66 .095 .34 at 0 1.56 .97
 row steps 3 0 .1 -.13
  box step pale .68 .16 .25 at 0 .1 1.32
 end
 orb knob brass .044 .044 .045 at .15 .92 1.06
 box hatch glass .275 .26 .02 at 0 1.216 1.058
 orb window glass .15 .15 .07 at 0 3.78 .69
 hoop frameA brass .17 .029 at 0 3.78 .7 rot 90 0 0
 box mullion trim .03 .32 .018 at 0 3.78 .754
 box cross trim .32 .03 .02 at 0 3.78 .755
 orb port glass .15 .15 .07 at .65 1.54 .63 rot 0 46 0
 hoop frameB brass .17 .029 at .65 1.54 .63 rot 90 46 0
end

group pier at 1 .04 2.4 rot 0 18 0
 row deck 21 0 0 .205
  box slat oak 1.38~1.5 .124 .191 at 0 .51 0
  row pins 2 .93 0 0 at -.465 .573 0 near 19
   rod bolt trim .017 .013 .014
  end
 end
 row pairs 5 0 0 1
  use l post at -.62 0 0
  use r post at .62 0 0
  box cross oak 1.4 .17 .13 at 0 .39 0
 end
 row side 2 1.24 0 0 at -.62 0 0
  box beam oak .13 .2 4.23 at 0 .32 2
  row rails 4 0 0 1 at 0 .9 0
   rod a pale .023 .023 .52 rot 106 0 0
   rod b pale .023 .023 .52 at 0 -.143 .5 rot 74 0 0
  end
 end
 row stair 6 0 0 .18
  box tread pale 1.02 .16 .19 at 0 1.04:-.092 .56
 end
 row ladder 2 .43 0 0 at -.2 -.25 4.24
  rod side trim .034 .034 .92
  hoop lip trim .1 .03 at 0 .63 -.095 rot 0 0 90
 end
 row rungs 4 0 .22 0 at 0 -.13 4.24
  box rung oak .49 .042 .09
 end
 rod peg brass .025 .025 .29 at .62 1 4 rot 90 0 0
 group buoy at .62 .79 4.23 rot 90 0 0
  hoop ring stripe .214 .072
  ring ties 4 .21
   box tape sail .108 .15 .152
  end
 end
end

use moored skiff at 4.65 .092 3.2 rot 0 -39 -3 bob .062 3 sway 2 4
use afloat skiff at -5.65 .085 2.22 rot 0 -54 2 bob .071 4 scale 1.21 1.21 1.21
group birds spin 0 -6 0
 scatter flight 7 3.1 2.5 at 3 6.1 -.85
  use tern gull at 0 -.5~.7 0 scale .8 .8 .8 bob .18 4~7 sway 9 3~6
 end
end
