little 1
// Autumn letters / 白樺の郵便局
// Abstraction A2 · Painterly — clear silhouettes, visible joints, selective detail.
seed 8317
view 7.7 3.45 12.85 0 2.57 0
sky #73b5cb #ffecd0
sun 7 6.4 4
land 0 #9caf69

mat enamel #e73a2e metal
mat coal #3e3743 matte
mat iron #244957 metal
mat copper #b43e29 metal
mat brass #f7ad36 metal
mat paper #fffae1 matte
mat plaster #ffdfa8 rock
mat cedar #9a4d30 wood
mat pine #235c60 wood
mat roof #288080 metal
mat edge #183f50 wood
mat amber #ffa541 glow
mat stone #bea99a rock
mat bark #fff6da matte
mat ink #584754 wood
mat gold #f3b651 leaf
mat honey #e89138 leaf
mat flame #cf5d36 leaf
mat fern #a7b944 leaf
mat olive #4a8349 leaf
mat spruce #25675f leaf
mat moss #739942 leaf
mat lemon #ffdd70 leaf
mat twig #825334 wood
mat sage #598d73 leaf
mat spruceTip #77a17c leaf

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
    group flower at -.424 -.691 .235 rot -8~27 0 -14~14 scale 1 .74~1.32 1
      rod stem olive .016 .009 .218
      orb left moss .046 .113 .066 at -.069 .076 0 rot 0 0 51
      orb right olive .053 .127 .078 at .07 .103 .01 rot 0 0 -44
      orb bud #ef472e .081 .084 .046 at 0 .221 .013 rot -27 0 0
      orb eye lemon .031 .029 .027 at 0 .239 .054
    end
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

// The stem starts at the fork. All five blades meet it.
// Close details belong to the branch, not the outline of the crown.
def spray
  rod mid twig .021 .011 .59
  orb one gold .084 .156 .028 at .105 .202 0 rot 0 0 -52
  orb two flame .075 .14 .03 at -.091 .294 .008 rot 0 0 50
  orb three lemon .075 .162 .03 at .099 .412 0 rot 0 0 -42
  orb four honey .071 .145 .028 at -.102 .5 0 rot 0 0 49
  orb five gold .086 .159 .033 at .03 .687 0 rot 0 0 -12
end

// The twig ends INSIDE its first pad. Layered pads overlap each other.
def fan
  rod twig twig .045 .018 .94
  rod left twig .028 .011 .656 at 0 .267 0 rot 0 -7 52
  rod right twig .023 .01 .854 at 0 .334 0 rot 0 -32 -42
  orb shade honey .86 .295 .633 at -.02 .935 .04 rot 0 -19~19 18
  orb mid gold .688 .313 .538 at .287 1.271 -.18 rot 7 19 28
  orb sun lemon .474 .187 .431 at -.219 1.181 .173 rot 9 -19 15
  orb hem flame .385 .218 .337 at -.52 .674 -.068 rot 0 0 37
  orb fold gold .321 .167 .361 at .49 .973 .31 rot 5 -11 17
  orb light lemon .284 .141 .224 at .56 1.47 -.059 rot 7 -5 19
end
def bough
  rod arm bark .098 .046 1.39
  rod joint twig .057 .042 .326 at 0 1.074 0
  group fork at 0 1.38 0 rot 0 0 32 sway 1.3 6~11
    use endFan fan rot -6 0 -22~-8
    use sideFan fan rot -10 119~155 -59~-38 scale .71 .92 .76
    use drop spray rot 41 30~78 -112 near 16
  end
end
def birch
  rod stem bark .218 .073 6.82
  rod shoe bark .304 .201 .62
  group branches rot 0 0~360 0
    row levels 6 0 .512 0 at 0 2.68~3.28 0
      use split bough rot -8~12 0:137.5 -58~-44 scale .78~1.09 .79~1.14 .89~1.25
    end
    use crest fan at 0 6.51 0 rot 0 93 -16 scale 1.46 1.1 1.23
    use top fan at 0 5.87 0 rot -14 181 -44 scale 1.36 1.31 1.32
  end
end

def young
  rod trunk bark .205 .06 6.1
  ring limbs 3 .012 at 0 3.12 0
    use endFan fan at 0 0:.74 0 rot 0 0 -41 scale 1.6 1.72 1.41
  end
  use top fan at 0 5.89 0 scale 1.65 1.51 1.76
end

def shrub
  rod root twig .09 .048 .31
  group fork at 0 .27 0 rot 0 0~360 0
    rod a twig .044 .021 .44 rot 0 0 54
    rod b twig .038 .018 .51 rot 0 0 -59
    orb first olive .518 .322 .516 at -.34 .254 0 rot 0 -22 12
    orb second moss .48 .316 .38 at .37 .24 -.12 rot 10 17 -14
    orb third fern .44 .255 .467 at -.046 .485 .12 rot 0 5 -8
  end
end
def fir
  rod stem ink .201 .104 4.81
  orb low spruce 1.86 1.31 1.8 at 0 1.79 0
  orb mid sage 1.48 1.58 1.39 at .21 3.293 0
  orb tip spruceTip 1.11 1.95 1.16 at -.11 4.54 .13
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
    use tree young at -1.07~1.07 0 0 scale 1 .812~1.5 1
  end
  row east 7 0 0 -2.92 at 11.4 0 2
    use tree young at -1.07~1.07 0 0 scale 1 .812~1.5 1
  end
  row meander 104 .344 0 .418 at -6.571 -.113 21.647
    orb trail #f4c480 1.15~1.46 .151 .997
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
    orb hill #80a199 4~12 7~15 7~11
  end
  scatter highland 13 132 12 at 0 -6 -61
    orb peak #7490a0 8~21 14~24 11~16
  end
  row path 42 -.145 0 .418 at -.685 -.117 4.145
    orb loam #f4c480 1.22~1.48 .155 .93
  end
  row curve 8 .151 0 .414 at -1.826 -.116 1.286
    orb bed #f4c480 1.048~1.157 .154 .923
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
  orb bud paper .116 .032 .052 at 0 .291 0 rot -10 15 -4
  orb bell paper .103 .031 .055 at 0 .291 0 rot 9 101 -5
  orb heart gold .04 .027 .04 at 0 .326 0
  orb leaf moss .05 .127 .034 at .069 .151 0 rot 0 0 -44
end
def toadstool
  rod stem paper .087 .049 .276
  orb cap enamel .211 .153 .211 at 0 .294 0
  ring spots 5 .138 at 0 .409 0
    orb dot paper .033 .016 .032
  end
end
group small near 31 rot 0 31 0
  scatter west 67 3.665 5.146 at -4.602 0 3.946
    use flower bloom scale .928 .56~1.87 .928 sway 5 3~5
  end
  scatter east 62 3.771 3.116 at 3.695 0 4.56
    use flower bloom scale 1 .69~1.77 1 sway 6 3~6
  end
  scatter sprigs 22 1.216 3.15 at .943 0 2.38
    use flower bloom scale .87 .52~1.46 .87 sway 8 4~6
  end
  scatter litter 80 10.043 5.188 at 0 .062 3.484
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
// A2 - A sealed letter at the entrance
def benchEnd
  box front cedar .09 .425 .09 at 0 .2125 .185
  box rear cedar .09 .85 .09 at 0 .425 -.245
  box rail cedar .095 .1 .485 at 0 .36 -.03
end
def bench
  use left benchEnd at -.615 0 0
  use right benchEnd at .615 0 0
  box apron cedar 1.245 .112 .075 at 0 .352 .185
  box seat cedar 1.56 .08 .49 at 0 .44 0
  box back cedar 1.56 .24 .08 at 0 .76 -.2
end
group waiting rot 0 31 0
  group entrance at -.19 0 2.5 rot 0 -15 0
    use seat bench
    use note letter at -.14 .642 -.0972 rot -18 0 0 scale .74 .74 .69
  end
end
