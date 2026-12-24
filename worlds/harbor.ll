little 1
// 潮待ちの灯台  ·  An island post office in the inner sea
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

// Reusable vocabulary in this file only
def cypress
  rod trunk oak .12 .085 .57
  orb leaf pine .29 1.05 .29 at 0 1.22 0
  orb crown moss .246 .76 .24 at -.03 1.55 .02
end
def cottage
  box house wall 2 1.26 1.57 at 0 .63 0
  tri gable wall -1 1.26 .785 1 1.26 .785 0 2 .785
  tri back wall -1 1.26 -.785 1 1.26 -.785 0 2 -.785
  box roofL tile 1.48 .13 1.96 at -.54 1.61 0 rot 0 0 36
  box roofR stripe 1.48 .13 1.96 at .54 1.61 0 rot 0 0 -36
  box chimney wall .27 1 .26 at .58 1.79 -.37
  box cap tile .32 .1 .32 at .58 2.29 -.37
  box door trim .44 .96 .06 at .25 .48 .79
  orb knob brass .04 .04 .04 at .37 .51 .84
  box window glass .42 .46 .04 at -.51 .74 .79
  box bar wall .035 .47 .06 at -.51 .74 .8
  box flower oak .54 .14 .16 at -.51 .48 .86
  row side 2 0 0 .69
    box pane glass .04 .39 .35 at 1 .78 -.39
    box sill wall .09 .07 .44 at 1 .55 -.39
  end
  orb eye trim .15 .15 .06 at 0 1.55 .79
end
def post
  rod pile oak .091 .084 1.03
  rod band trim .088 .088 .09 at 0 .83 0
  rod cap wall .085 .085 .10 at 0 1 0
end
def skiff
  orb hull stripe .46 .26 1.2
  orb rim sail .465 .12 1.18 at 0 .135 0
  orb inside oak .39 .1 1.03 at 0 .2 0
  rod mast oak .04 .028 2.19 at 0 .2 0
  tri main sail .005 2.32 .073 .01 .52 .08 .16 .52 1.05
  tri jib #ffb234 0 2.08 -.105 -.12 .48 -1.07 0 .48 -.09
  tri pennant stripe 0 2.41 0 0 2.23 0 -.07 2.32 .58
end
def gull
  tri a sail 0 0 0 -.51 .19 -.04 -.22 -.02 .19
  tri b sail 0 0 0 .51 .19 -.04 .22 -.02 .19
  orb body sail .062 .05 .18
end

// Outer sea and stepped rocky coast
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
  use west cottage at -1.43 1.12 1.17 rot 0 19 0 scale .91 .91 .91
  use east cottage at 1.48 1.12 -.29 rot 0 56 0 scale .84 .84 .84
  use left cypress at -2.63 1.08 .49 scale 1 1.35 1
  use right cypress at 2.53 1.08 -.88
  row grove 5 .82 0 -.1 at -1.9 1.08 -1.64
    use tree cypress scale 1 .78~1.45 1
  end
  scatter flowers 94 3.4 1.22 at .42 1.11 1.55 near 27
    orb bloom #ffce51 .055 .034~.14 .056
  end
end

group beacon at -.47 1.1 -.53
  rod base pale 1.16 1.03 .45
  rod low wall 1.02 .84 1.7 at 0 .44 0
  rod red stripe .844 .73 1.12 at 0 2.13 0
  rod high wall .734 .621 1.14 at 0 3.24 0
  rod gallery trim .67 1.04 .22 at 0 4.37 0
  rod walk wall 1.05 1.05 .112 at 0 4.583 0
  hoop rim trim .99 .026 at 0 5.074 0
  ring rail 22 .99 at 0 4.67 0
    rod pillar trim .019 .019 .42
  end
  ring lantern 8 .54 at 0 4.68 0
    rod stud trim .045 .044 .87
  end
  orb light lamp .433 .407 .433 at 0 5.14 0
  group lens at 0 5.16 0 spin 0 45 0
    orb flare lamp .19 .18 .102 at 0 0 .57
    box plate brass .44 .48 .07 at 0 0 -.37
  end
  rod eave trim .772 .79 .119 at 0 5.53 0
  rod hat stripe .852 .128 .59 at 0 5.64 0
  rod needle brass .053 .018 .53 at 0 6.21 0
  orb bead brass .091 .091 .091 at 0 6.74 0
  box door trim .48 1.2 .185 at 0 .91 .92
  orb window glass .121 .178 .094 at 0 3.78 .697
  orb port glass .111 .167 .097 at .65 1.54 .628
end

group pier at 1 .04 2.4 rot 0 18 0
  row deck 21 0 0 .205
    box slat oak 1.38~1.5 .124 .191 at 0 .51 0
  end
  row pairs 5 0 0 1
    use l post at -.62 0 0
    use r post at .62 0 0
  end
  row stair 5 0 0 .18
    box tread pale 1.02 .16 .19 at 0 1:-.11 -.49
  end
end
use moored skiff at 4.1 .092 2.84 rot 0 -39 -3 bob .062 3 sway 2 4
use afloat skiff at -5 .085 1.97 rot 0 -54 2 bob .071 4 scale 1.21 1.21 1.21
group birds spin 0 -6 0
  scatter flight 7 3.1 2.5 at 3 6.1 -.85
    use tern gull at 0 -.5~.7 0 scale .8 .8 .8 bob .18 4~7 sway 9 3~6
  end
end
