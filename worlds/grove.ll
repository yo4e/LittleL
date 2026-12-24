little 1
// 白樺の森の郵便局　　The last collection
seed 8317
view 6 3.3 10 0 1.8 0
sky #729ec6 #ffedbd
sun 9 4.2 .7
land 0 #b0ad54

mat enamel #fa3324 metal
mat coal #302d39 matte
mat iron #213f46 metal
mat copper #ab4824 metal
mat brass #f7ad36 metal
mat paper #fffae1 matte
mat plaster #ffdfa3 rock
mat cedar #844333 wood
mat pine #235756 wood
mat roof #287378 metal
mat edge #14363d wood
mat amber #ffaf42 glow
mat stone #aba092 rock
mat bark #fff9e5 matte
mat ink #3a363c wood
mat gold #ffd449 leaf
mat honey #e99424 leaf
mat flame #e36825 leaf
mat fern #778f37 leaf
mat olive #526934 leaf
mat spruce #305953 leaf
mat moss #92a941 leaf

// Try appending this line, then zoom out and back.
// edit mail/post/body tint #297cff
group mail rot 0 31 0 near 44
  group post at 1.46 .025 3.92 rot 0 -12 0
    rod body enamel .526 .526 1.49 at 0 .36 0
    rod base stone .69 .62 .18
    rod boot iron .574 .526 .23 at 0 .17 0
    hoop foot brass .527 .024 at 0 .4 0
    rod lip copper .565 .605 .105 at 0 1.83 0
    orb hat enamel .606 .243 .606 at 0 1.931 0
    hoop bead brass .59 .022 at 0 1.93 0
    orb tip brass .078 .094 .078 at 0 2.204 0
    box rim brass .724 .225 .161 at 0 1.595 .455
    box slot coal .647 .132 .027 at 0 1.596 .545
    box visor copper .79 .048 .235 at 0 1.724 .493 rot 9 0 0
    box bar paper .415 .054 .057 at 0 1.304 .511
    box cross paper .415 .054 .057 at 0 1.175 .511
    box stem paper .057 .252 .042 at 0 1.026 .526
    box schedule brass .365 .256 .047 at 0 .66 .506
    box hours paper .324 .219 .035 at 0 .66 .523
    row lines 3 0 .042 0
      box text iron .14~.26 .014 .009 at 0 .62 .545
    end
  end
end

def letter
  box sheet paper .72 .45 .035
  tri flap #f4c889 -.36 .225 .019 0 -.08 .019 .36 .225 .019
  tri fold paper -.36 .225 .021 0 -.039 .021 .36 .225 .021
  orb seal enamel .061 .061 .018 at 0 -.026 .025
end
def window
  box trim pine 1.115 1.317 .116
  box pane amber .94 1.12 .056 at 0 0 .068
  box bar pine .05 1.14 .046 at 0 0 .112
  row slats 2 0 .395 0
    box frame pine .96 .046 .043 at 0 -.197 .111
  end
  box sill paper 1.26 .087 .254 at 0 -.663 .041
  box planter cedar 1.094 .235 .324 at 0 -.79 .137
  row pots 6 .17 0 0
    orb leaf olive .15 .125~.263 .137 at -.424 -.644 .239
    orb bud enamel .076 .081 .072 at -.41 -.61~-.447 .316
  end
end
def lantern
  box arm iron .079 .075 .344 at 0 .174 .095
  rod shade iron .188 .055 .118 at 0 .087 .237
  rod light amber .106 .129 .258 at 0 -.171 .237
  rod foot iron .059 .135 .081 at 0 -.242 .237
end
def station
  box plinth stone 5.46 .422 3.95 at 0 .212 0
  box walls plaster 5.28 2.76 3.8 at 0 1.74 0
  tri face plaster -2.64 3.12 1.9 2.64 3.12 1.9 0 5.211 1.9
  tri rear plaster -2.64 3.12 -1.9 2.64 3.12 -1.9 0 5.211 -1.9
  row pairs 2 5.194 0 0
    box beams cedar .166 2.991 3.89 at -2.597 1.806 0
    use pane window at -1.584:-2.026 1.64 1.935
  end
  row sides 2 0 0 1.74
    use pane window at 2.681 1.633 -.87 rot 0 90 0
  end
  box lintel cedar 5.38 .172 .209 at 0 3.067 1.919
  box beam cedar .14 2.073 .093 at 0 4.04 1.936
  row struts 2 1.84 0 0
    box wood cedar .117 1.35 .085 at -.92 3.79 1.936
  end
  row slopes 2 3.07 0 0 at -1.535 3.99 0
    group roof rot 0 0 38.37:-76.74
      box eaves edge 4.02 .213 4.844
      box slope roof 4.04 .123 4.89 at 0 .141 0
      box fascia paper 4.046 .146 .096 at 0 .04 2.452
      row seams 13 0 0 .395
        box rib pine 4.02 .054 .049 at 0 .211 -2.37
      end
    end
  end
  box ridge copper .156 .173 5.06 at 0 5.406 0
  box flue cedar .589 2.06 .556 at 1.754 4.694 -.876
  box cap stone .731 .177 .701 at 1.754 5.741 -.876
  rod chimney copper .182 .182 .315 at 1.754 5.81 -.876
  box sign pine 1.653 1.016 .231 at 0 3.878 2.066
  box border brass 1.526 .89 .036 at 0 3.878 2.19
  box field edge 1.463 .822 .022 at 0 3.878 2.215
  use crest letter at 0 3.878 2.259 scale 1.52 1.4 1
  box jamb cedar 1.451 2.154 .168 at 0 1.405 1.922
  box door pine 1.176 2.036 .131 at 0 1.371 2.006
  box inset edge .964 .609 .04 at 0 .795 2.083
  box panel pine .886 .541 .051 at 0 .795 2.095
  orb port amber .328 .328 .044 at 0 1.875 2.065
  hoop trim brass .338 .037 at 0 1.875 2.099 rot 90 0 0
  box mail brass .577 .11 .062 at 0 1.271 2.088
  orb knob brass .071 .071 .07 at .468 1.192 2.155
  use left lantern at -.827 2.172 1.969
  use right lantern at .827 2.172 1.969
  row awning 9 .221 0 0 at -.884 2.853 1.974 rot 21 0 0
    box canvas #de4429 .223 .081 .926 at 0 0 .462
    orb hem #de4429 .11 .128 .04 at 0 -.053 .919
  end
  row bands 4 .442 0 0 at -.663 2.853 1.974 rot 21 0 0
    box canvas paper .222 .089 .928 at 0 0 .463
    orb hem paper .112 .13 .041 at 0 -.053 .925
  end
  row steps 3 0 .114 -.31 at 0 .059 2.835
    box slab stone 1.96:-.091 .118 .543
  end
end

def birch
  rod stem bark .248 .128 6.3
  rod root ink .268 .212 .49
  rod limb bark .117 .052 2.87 at -.077 3.132 0 rot -6 0 29
  rod fork bark .101 .039 2.82 at .052 3.96 0 rot 9 0 -37
  group leaves at 0 4.727 0 sway 1.8 6~9
    orb under honey 2.02 1.23 1.88 at 0 1.267 0
    orb tip gold 1.61 1.88 1.45 at .25 2.43 -.27
    orb left gold 1.13 1.044 1.13 at -1.427 .824 .05
    orb right honey 1.257 .91 1.358 at 1.571 1.418 .389
    orb tassel flame .69 .64 .905 at -1.796 .239 .162
    orb fringe gold .955 .671 .93 at .393 1.259 1.486
  end
end
def markings
  row scars 17 0 .296 0 at 0 .414 0
    group patch rot 0 -85~85 0
      orb streak ink .062~.154 .019~.062 .032 at 0 -.09~.09 .228:-.0057 rot 0 0 -12~12
      box line ink .038~.119 .014~.027 .024 at .035 .097~.179 .225:-.0057
    end
  end
  row roots 6 0 .093 0
    orb patch ink .074~.146 .074 .046 at -.12~.12 .285 .218
  end
end
def shrub
  orb mass olive .714 .554 .624
  orb top fern .621 .568 .551 at .309 .203 .092
  orb light moss .454 .384 .583 at -.351 .128 .266
end
def fir
  rod stem ink .212 .134 1.821
  rod low spruce 1.854 .062 4.86 at 0 .619 0
  rod mid spruce 1.434 .068 4.811 at 0 1.971 0
  rod tip #527969 1.036 0 3.857 at 0 3.57 0
end

group clearing rot 0 31 0
  use office station at -1.129 0 -1.434 rot 0 -15 0
  use a birch at -5.087 0 3.568 rot 0 0 4
  use b birch at -6.827 0 .334 rot 0 0 -5 scale .84 1.12 .84
  use c birch at -5.833 0 -3.07 rot 0 0 7
  use d birch at 5.21 0 3.123 rot 0 0 -3 scale 1.14 1.08 1.14
  use e birch at 6.176 0 -.44 rot 0 0 6
  use f birch at 3.182 0 -2.443 rot 0 0 -5 scale .84 1.16 .84
  use g birch at 8.2 0 -3.57
  use h birch at -7.84 0 -5.11
  use i birch at -3.642 0 -6.87
  use j birch at 1.558 0 -8.3
  use k birch at .305 0 -5.62 scale 1.1 1.31 1.1
  row west 7 0 0 -2.81 at -10.7 0 2
    use tree birch at -1.07~1.07 0 0 scale 1 .812~1.5 1
  end
  row east 7 0 0 -2.92 at 11.4 0 2
    use tree birch at -1.07~1.07 0 0 scale 1 .812~1.5 1
  end
  row meander 104 .344 0 .418 at -6.571 -.113 21.647
    orb trail #e7bd7b 1.15~1.46 .151 .997
  end
  scatter groveW 28 15 29 at -23 0 1
    use tree fir scale 1 .63~1.42 1
  end
  scatter groveE 28 15 29 at 23 0 1
    use tree fir scale 1 .63~1.42 1
  end
  scatter distant 53 62 15 at 0 0 -20
    use tree fir scale 1 .68~1.76 1
  end
  scatter foothills 19 87 12 at 0 -3 -39
    orb hill #728f87 4~12 7~15 7~11
  end
  scatter highland 13 132 12 at 0 -6 -61
    orb peak #788798 8~21 14~24 11~16
  end
  row path 42 -.145 0 .418 at -.685 -.117 4.145
    orb loam #e7bd7b 1.22~1.48 .155 .93
  end
  row curve 8 .151 0 .414 at -1.826 -.116 1.286
    orb bed #e7bd7b 1.048~1.157 .154 .923
  end
  scatter westHedge 17 3.815 8.61 at -6.687 0 -.142
    use bush shrub scale 1 .68~1.62 1
  end
  scatter eastHedge 17 3.245 8.67 at 6.87 0 -.854
    use bush shrub scale 1 .78~1.49 1
  end
  scatter rear 15 14 3.255 at 0 0 -5.617
    use bush shrub scale 1 .92~1.77 1
  end
  use front shrub at -3.627 0 1.183
  use corner shrub at .935 0 1.378
end

group barkDetails near 26 rot 0 31 0
  use a markings at -5.087 0 3.568 rot 0 0 4
  use b markings at -6.827 0 .334 rot 0 0 -5 scale .84 1.12 .84
  use c markings at -5.833 0 -3.07 rot 0 0 7
  use d markings at 5.21 0 3.123 rot 0 0 -3 scale 1.14 1.08 1.14
  use e markings at 6.176 0 -.44 rot 0 0 6
  use f markings at 3.182 0 -2.443 rot 0 0 -5 scale .84 1.16 .84
  use g markings at 8.2 0 -3.57
  use h markings at -7.84 0 -5.11
  use i markings at -3.642 0 -6.87
  use j markings at 1.558 0 -8.3
  use k markings at .305 0 -5.62 scale 1.1 1.31 1.1
end

def wheel
  hoop tyre coal .472 .049
  hoop rim brass .435 .013
  ring spokes 14 .012
    box spoke #d4cbb2 .012 .012 .431 at 0 0 .218
  end
  orb hub brass .073 .085 .073
end
group route near 26 rot 0 31 0
  group bicycle at 3.605 .008 1.263 rot 0 -13 0
    row hubs 2 1.593 0 0 at -.795 .529 0
      use cycle wheel rot 90 0 0
    end
    rod fork iron .036 .036 1.13 at .8 .529 .063 rot 0 0 13
    rod head enamel .044 .044 .396 at .66 1.119 .069 rot 0 0 13
    rod bar iron .037 .037 .614 at .55 1.611 -.307 rot 90 0 0
    rod seat iron .039 .039 .896 at -.105 .521 .08 rot 0 0 14
    orb saddle cedar .214 .063 .137 at -.327 1.421 .072
    tri brace enamel -.803 .526 .05 -.116 .526 .05 -.799 .582 .05
    rod stay enamel .028 .028 .855 at -.796 .53 .064 rot 0 0 -37
    rod down enamel .054 .054 1.067 at -.106 .525 .073 rot 0 0 -46
    rod top enamel .047 .047 .941 at -.27 1.197 .073 rot 0 0 -85
    hoop ring iron .158 .026 at -.09 .514 .105 rot 90 0 0
    box rack iron .783 .054 .444 at -.875 1.096 0
    box bag cedar .644 .472 .265 at -.833 .882 .307
    box flap copper .68 .223 .301 at -.833 1.031 .323
    use label letter at -.833 .959 .478 scale .492 .492 .492
    box basket #ce853a .472 .362 .53 at .915 1.286 .023
    box rim cedar .501 .047 .567 at .915 1.469 .023
    use parcel letter at .912 1.531 .111 rot 11 0 -9 scale .568 .568 .568
  end
  group fence at 2.75 0 -1.167 rot 0 -9 0
    row stakes 11 .479 0 0
      box slat #e8bb7a .338 1.141 .122 at 0 .573 0
      tri tip #e8bb7a -.169 1.14 .061 .169 1.14 .061 0 1.338 .061
    end
    row rails 2 0 .58 0
      box beam cedar 5.373 .119 .127 at 2.381 .303 -.111
    end
  end
end

def bloom
  rod stem olive .014 .008 .291
  orb bud paper .088 .042 .083 at 0 .291 0
  orb heart gold .041 .034 .04 at 0 .326 0
  orb leaf fern .04 .119 .029 at .053 .151 0 rot 0 0 -44
end
def toadstool
  rod stem paper .087 .049 .276
  orb cap enamel .211 .153 .211 at 0 .294 0
  ring spots 5 .138 at 0 .409 0
    orb dot paper .033 .016 .032
  end
end
group small near 16 rot 0 31 0
  scatter west 97 3.665 5.146 at -4.602 0 3.946
    use flower bloom scale .928 .56~1.87 .928 sway 5 3~5
  end
  scatter east 98 3.771 3.116 at 3.695 0 4.56
    use flower bloom scale 1 .69~1.77 1 sway 6 3~6
  end
  scatter sprigs 47 1.216 3.15 at .943 0 2.38
    use flower bloom scale .87 .52~1.46 .87 sway 8 4~6
  end
  scatter litter 126 10.043 5.188 at 0 .062 3.484
    orb leaf honey .047~.096 .011 .026~.062 rot 0 0 -12~12
    orb next gold .034~.091 .009 .035 at .151 0 -.152
  end
  scatter flying 52 12.614 5.212 at 0 3.953 -1.085
    orb leaf gold .048~.118 .015 .043 at 0 -2.5~2.76 0 spin 0 24~65 35~92 bob .17~.65 4~8
  end
  scatter mushrooms 8 1.55 .98 at -3.839 0 4.817
    use cap toadstool scale .78 .61~1.31 .78
  end
  use large toadstool at 2.213 0 4.708
  use small toadstool at 2.471 0 4.794 scale .73 .67 .73
end
