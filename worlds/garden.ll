little 1
// The Tide of Pollen   |   月を汲む庭
seed 70417
view 0 4.85 19 0 4.95 0
sky #090e31 #514a85
sun -5 5 3
water 0 #143d58

mat moonlight #fff2c6 glow
mat cell #ffe69e glow
mat brass #e6a654 metal
mat copper #b66b37 metal
mat bone #f3d8a9 matte
mat jade #16878b metal
mat tile #154864 metal
mat base #1a2443 rock
mat lake #34b9b7 metal
mat reed #155e65 leaf
mat blade #279d89 leaf
mat stripe #69d4b0 leaf
mat cortex #b52f68 leaf
mat carmine #fc5575 leaf
mat blush #ff9785 leaf
mat pollen #ffb152 glow
mat dew #95fff3 glow

// Each sepal turns at its own foot.
def sepal
  orb silk cortex 0.395 0.135 1.04 at 0 0 0.96
  orb lining carmine 0.355 0.095 0.97 at 0 0.074 0.93
  tri point carmine -0.268 0.075 1.56 0.268 0.075 1.56 0 0.28 2.31
  tri seam blush -0.057 0.175 0.83 0.057 0.175 0.83 0 0.28 2.31
  orb tear cell 0.046 0.046 0.046 at 0 0.32 2.35
end

def petal
  orb face blush 0.405 0.162 0.92 at 0 0 0.79
  orb streak pollen 0.076 0.038 0.66 at 0 0.144 0.74
  tri tip blush -0.24 0.062 1.39 0.24 0.062 1.39 0 0.21 1.94
end

def blossom
  ring outer 9 0.12
    use wing sepal rot -17~-12 0 0
  end
  ring inner 7 0.085 rot 0 18 0
    use fan petal rot -40~-34 0 0
  end
  orb heart brass 0.47 0.29 0.47 at 0 0.26 0
  orb eye cell 0.32 0.35 0.32 at 0 0.48 0
  ring lashes 12 0.21 at 0 0.41 0 spin 0 4 0
    group lash rot 24 0 0
      rod ray brass 0.026 0.012 0.77
      orb seedpod pollen 0.078 0.126 0.078 at 0 0.78 0
    end
  end
  hoop crown brass 0.33 0.024 at 0 1.2 0
  orb pearl moonlight 0.185 0.185 0.185 at 0 1.32 0 bob 0.095 4
end

def plant
  rod stem reed 0.126 0.067 3.57
  rod cup reed 0.089 0.39 0.42 at 0 3.14 0
  hoop collar brass 0.181 0.033 at 0 3.27 0
  ring leaves 9 0.05
    group frond rot -56~-17 0 0 at 0 0.16:0.16 0
      orb leaf blade 0.34 0.087 1.16 at 0 0 1.08
      tri rib stripe -0.047 0.09 0.55 0.047 0.09 0.55 0 0.03 2.25
    end
  end
  use bloom blossom at 0 3.55 0 rot 41 0 0 sway 3 7
end

// Inverted bowls with hanging droplets and an orbiting rim.
def vessel
  rod keel base 0.32 2.43 1.25 at 0 -1.91 0
  rod belt copper 1.64 2.32 0.26 at 0 -1.17 0
  rod wall jade 2.26 3.58 0.63 at 0 -0.92 0
  rod edge tile 3.6 3.6 0.31 at 0 -0.31 0
  hoop lip brass 3.6 0.072
  hoop stripeLow brass 3.51 0.05 at 0 -0.33 0
  rod pool lake 3.41 3.41 0.041
  hoop poolEdge bone 3.28 0.059 at 0 0.05 0
  hoop halo brass 3.998 0.026 at 0 -0.24 0 rot 0 0 7
  ring drops 16 3.48 at 0 -0.3 0
    group pendant scale 1 0.6~1.48 1
      rod wire brass 0.023 0.016 0.72 rot 180 0 0
      orb bead dew 0.061 0.115 0.061 at 0 -0.73 0
    end
  end
  ring stones 24 3.61 at 0 -0.154 0 spin 0 2 0
    orb stone cell 0.05 0.051 0.05
  end
  rod tip brass 0.026 0.355 0.41 at 0 -2.25 0
end

def pavilion
  use bowl vessel
  ring pillars 10 3.12 rot 0 18 0
    rod step bone 0.224 0.22 0.19
    rod foot brass 0.209 0.108 0.38 at 0 0.18 0
    rod post bone 0.102 0.084 1.96 at 0 0.55 0
    rod capital brass 0.098 0.23 0.33 at 0 2.43 0
    rod support bone 0.145 0.16 0.95 at 0 2.73 0
    hoop cuff brass 0.118 0.031 at 0 0.82 0
  end
  ring bays 10 2.97
    box left bone 1.265 0.118 0.17 at -0.48 3.08 0 rot 0 0 39
    box right bone 1.265 0.118 0.17 at 0.48 3.08 0 rot 0 0 -39
    rod chain brass 0.017 0.017 0.38 at 0 3.15 0
    orb lamp cell 0.115 0.216 0.115 at 0 3.01 0
    box rail brass 1.94 0.056 0.068 at 0 0.48 0
  end
  rod lintel copper 3.42 3.63 0.19 at 0 3.53 0
  rod eaves tile 4.12 2.93 0.39 at 0 3.72 0
  hoop roofEdge brass 4.1 0.064 at 0 3.735 0
  rod cone jade 2.94 1.48 1.32 at 0 4.1 0
  hoop lower brass 2.94 0.059 at 0 4.11 0
  rod lantern tile 1.48 0.49 1.13 at 0 5.42 0
  hoop upper brass 1.49 0.062 at 0 5.42 0
  ring ribs 20 0.49 at 0 6.55 0
    box ridge brass 0.048 0.076 1.54 at 0 -0.555 0.495 rot 48.8 0 0
    box spine brass 0.05 0.081 2.02 at 0 -1.78 1.73 rot 42 0 0
    box fin brass 0.064 0.096 1.33 at 0 -2.63 3.06 rot 18 0 0
  end
  rod cap brass 0.56 0.24 0.31 at 0 6.54 0
  rod spire brass 0.148 0.008 1.73 at 0 6.84 0
  orb lamp cell 0.301 0.301 0.301 at 0 7.46 0
  group clock at 0 7.46 0 spin 0 9 0
    hoop arc brass 0.66 0.036 rot 90 0 0
    hoop axis brass 0.56 0.028 rot 54 60 0
  end
  use flower plant scale 0.56 0.56 0.56
end

use court pavilion at 2.82 2.58 -2.3 bob 0.1 12
use west pavilion at -12.4 4.8 -9.4 scale 0.6 0.6 0.6 bob 0.16 14
use east pavilion at 13.1 5 -11.6 scale 0.72 0.72 0.72 bob 0.14 10

group orchard at -3.58 1.48 5.06 bob 0.11 9
  use raft vessel scale 0.683 0.57 0.683
  use queen plant rot 0 16 0
  use daughter plant at 1.49 0 0.47 rot 0 42 -17 scale 0.418 0.418 0.418
  use sister plant at -1.42 0 0.61 rot 0 -24 12 scale 0.49 0.49 0.49
end

group shore at 4.86 0.88 8.94 bob 0.055 7
  use raft vessel scale 0.53 0.32 0.53
  use bud plant rot 0 -31 9 scale 0.62 0.62 0.62
  use shoot plant at -1 0 0.59 rot 0 -20 14 scale 0.36 0.36 0.36
end

// The moon and its companion travel behind the west garden.
group lunar at -11.45 14.35 -22
  orb disk moonlight 3.07 3.07 3.07
  hoop thin brass 3.68 0.035 rot 90 0 0
  hoop path brass 4.95 0.046 rot 16 0 -16
  group planet spin 0 3 0 rot 0 45 0
    orb bead pollen 0.282 0.282 0.282 at 0 0 4.95
  end
end

scatter stars 184 75 17 at 0 0 -32
  orb spark moonlight 0.041 0.041 0.041 at 0 6~31 0 scale 0.48~1.7 0.46~2.2 1
end

scatter motes 88 18 13 at 0 0 1.5
  orb spore cell 0.021 0.024 0.021 at 0 0.65~7.5 0 bob 0.12~0.69 4~11
end

scatter ripples 39 37 26 at 0 0 -3
  hoop ringlet lake 0.23~1.19 0.016 at 0 0.025 0
  orb seed dew 0.042 0.067 0.042 at 0 0.16 0 bob 0.096 3~7
end
