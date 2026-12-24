little 1
// The Tide Clock of Iram
seed 1809
view 7.2 6.2 24 0 5.5 0
sky #327f9d #ffe7af
sun -9 6 4
land 0 #eaaa66
mat stone #db9358 rock
mat ivory #ffdb9c rock
mat brick #a34e32 rock
mat shadow #63312c rock
mat tile #086475 matte
mat gem #22c4c4 metal
mat brass #e89a3f metal
mat bronze #763f28 metal
mat gild #ffcf5e metal
mat flame #fff3bd glow
mat red #e73828 matte
mat frond #428063 leaf
mat grass #859d53 leaf
mat far #c46d49 rock
mat dune #f1b568 rock
mat night #203b61 matte

// Azure inlay marks the waterline on each pier.
def pier
  box heel brick 1.1 0.4 1.35 at 0 0.2 0
  box foot ivory 1.01 0.21 1.27 at 0 0.5 0
  box shaft stone 0.77 2.6 1 at 0 1.9 0
  box tide tile 0.8 0.36 1.03 at 0 1.48 0
  box seam gild 0.84 0.065 1.06 at 0 1.68 0
  box neck brick 0.89 0.24 1.15 at 0 3.06 0
  box crown ivory 1.1 0.26 1.33 at 0 3.31 0
end
def gate
  use left pier at -2.5 0 0
  use right pier at 2.5 0 0
  row stones 13 0 0 0 at 0 3.42 0
    group wedge rot 0 0 -90:15
      box block stone 0.67 0.77 1 at 0 2.5 0
      box crest ivory 0.765 0.17 1.08 at 0 2.94 0
    end
  end
  box key brick 0.68 1.15 1.17 at 0 5.98 0
  box eye tile 0.43 0.43 1.2 at 0 5.95 0 rot 0 0 45
  box pin gild 0.22 0.22 1.23 at 0 5.95 0 rot 0 0 45
end
def standard
  rod mast bronze 0.065 0.039 3.3
  orb finial gild 0.105 0.15 0.105 at 0 3.34 0
  group cloth at 0 3.12 0 sway 5 2.8
    tri banner red 0 0 0 0 -0.79 0 1.24 -0.59 0.25
    tri fold red 0 0 0 1.24 -0.59 0.25 1.24 -0.04 0.25
    tri tip red 1.24 -0.59 0.25 1.24 -0.04 0.25 2.39 -0.44 -0.14 sway 4 1.7
    tri thread gild 0 -0.79 0.01 1.24 -0.58 0.27 0 -0.7 0.01
  end
end
def watch
  row levels 5 0 1.42 0
    box step stone 5:-0.52 1.42 5:-0.52 at 0 0.71 0
    box ledge brick 5.1:-0.52 0.2 5.1:-0.52 at 0 1.24 0
    box lip ivory 5.23:-0.52 0.15 5.23:-0.52 at 0 1.38 0
  end
  box room tile 2.41 1.95 2.41 at 0 8.08 0
  ring sides 4 1.23 at 0 7.1 0
    box door shadow 0.86 1.31 0.11 at 0 0.69 0
    box frame ivory 0.19 1.88 0.26 at 1.06 0.95 0
    box mark gild 0.27 0.27 0.09 at 0 1.64 0 rot 0 0 45
  end
  box roof ivory 2.91 0.29 2.91 at 0 9 0
  rod cap brass 1.38 0.78 0.5 at 0 9.15 0
  use flag standard at 0 9.65 0
end
def palm
  rod trunk bronze 0.21 0.114 3.94 rot 0 0 -8
  ring leaves 9 0.03 at 0.55 3.84 0
    group leaf rot -12~26 0 0
      tri a frond 0 0 0 -0.34 0.56 0.84 0.34 0.56 0.84
      tri b grass -0.34 0.56 0.84 0.34 0.56 0.84 0 -0.33 2.04
    end
  end
end
def marker
  box cube brick 1.1 1.3 1.1 at 0 0.65 0
  box band tile 1.12 0.31 1.12 at 0 1.04 0
  box top ivory 1.26 0.24 1.26 at 0 1.46 0
  rod basin brass 0.24 0.51 0.28 at 0 1.58 0
  orb light flame 0.23 0.43 0.23 at 0 2.02 0 bob 0.055 2.6
end

// Distant escarpment and overlapping sand ridges
orb daystar flame 5 5 5 at -40 19 -42
scatter mesas 18 108 13 at -9 0 -41
  rod cliff far 4~7 2~3.8 4~14 scale 1.34 1 0.78
end
row teeth 7 4.9 0 -0.94 at 4 0 -23
  rod cliff brick 4.3 1.9 4~10
  rod peak far 2.08 0.72 5~13 at 0.21 0 0
end
scatter slopes 16 76 18 at -5 -0.84 -21
  orb sand dune 7~15 2~5 4~8 rot 0 0 -11~11
end
row margins 2 41 0 0 at -20 -0.64 0
  scatter shelf 8 4 27
    orb sand dune 5~9 2~4 5~9
  end
end
use west watch at -12.55 0 -4.3 scale 1.21 1.24 1.21
use east watch at 11.1 0 -5.2 scale 1 1.08 1
use farWest watch at -19.5 0 -15 scale 0.71 0.79 0.71
row court 4 6 0 0 at -9 0 -7.5
  use arch gate
end
row flanks 2 16 0 0 at -8 0 -1.6
  row arcade 2 0 0 6.1
    use arch gate rot 0 90 0
  end
end
use sentinel watch at -10.6 0 5.4 scale 0.72 0.6 0.72
use grove palm at -6.8 0 8.4
use sprout palm at -7.65 0 9.4 scale 0.62 0.65 0.62
use green palm at 8 0 8.5 rot 0 170 0 scale 1.23 1.33 1.23
use remote palm at 6.3 0 -4.2 scale 0.75 0.72 0.75
row paths 2 11.2 0 0 at -5.6 0 10.5
  scatter boulders 15 4.4 8
    orb rock stone 0.11~0.59 0.09~0.44 0.15~0.67
    tri shoot grass 0 0 0 0.44 0.85 0.17 0.24 0 0
    tri blade frond 0 0 0 -0.33 0.68 0.1 0 0 0.24
  end
end

// Twelve ascending brass-edged treads with a mosaic runner
row terrace 4 0 0.6 0
  box course stone 12:-0.65 0.6 10.8:-0.51 at 0 0.3 0
  box cap ivory 12.1:-0.65 0.115 10.9:-0.51 at 0 0.55 0
  box trim brick 12.03:-0.65 0.11 10.84:-0.51 at 0 0.42 0
end
row stairs 12 0 0 -0.5 at 0 0 10.4
  box tread ivory 5.35 0.2:0.2 0.53 at 0 0.1:0.1 0
  box runner tile 2.86 0.21:0.2 0.54 at 0 0.109:0.1 0
  box riser gild 2.98 0.043 0.057 at 0 0.19:0.2 0.269
  box lozenge gem 0.31 0.026 0.31 at 0 0.217:0.2 0 rot 0 45 0
  box left brick 0.48 0.5:0.2 0.51 at -2.45 0.25:0.1 0
  box right brick 0.48 0.5:0.2 0.51 at 2.45 0.25:0.1 0
end
row lights 2 6 0 0 at -3 0 10.48
  use base marker
  use high marker at 0 2.41 -6.4 scale 0.71 0.71 0.71
end
use ensign standard at -4.54 2.41 3.98
use streamer standard at 4.54 2.41 3.98 scale 0.8 0.8 0.8

// The instrument, supported at the south pole
rod table brick 4.11 3.88 0.32 at 0 2.41 0
rod dial tile 3.87 3.67 0.25 at 0 2.72 0
hoop bezel gild 3.72 0.088 at 0 2.96 0
ring divisions 36 3.47 at 0 2.98 0
  box notch ivory 0.097 0.035 0.4
end
rod hub bronze 2.09 0.77 0.69 at 0 2.97 0
rod collar brass 0.7 1.35 0.4 at 0 3.6 0
group clock at 0 8.24 0
  group calendar rot -77 17 0
    hoop rim brass 4.6 0.17
    hoop line gild 4.3 0.047
    ring marks 48 4.49
      box stroke bronze 0.088 0.16 0.52
    end
    ring hours 12 4.65
      box jewel tile 0.44 0.41 0.44 rot 0 45 0
      orb dot gild 0.122 0.106 0.122 at 0 0.22 0
    end
  end
  hoop meridian bronze 4.12 0.085 rot -53 80 0 spin 0 6 0
  hoop zodiac gild 4.96 0.073 rot -21 0 27
  hoop equator brass 3.16 0.058 rot 14 0 -37
  orb heart flame 1.39 1.39 1.39
  group rays rot -82 16 0
    hoop corona gild 1.62 0.095
    ring spikes 16 1.64
      tri ray gild -0.134 0 0 0.134 0 0 0 0 0.43
    end
  end
  group outer rot -21 0 27
    group motion spin 0 7 0
      group blue at -4.85 0 1.04
        orb globe tile 1.05 1.05 1.05
        hoop belt gem 1.038 0.054 rot 0 0 -12
        hoop rings gild 1.48 0.096 rot 0 0 -12
        hoop trail brass 1.76 0.027 rot 0 0 -12
      end
      orb pearl ivory 0.54 0.54 0.54 at 4.6 0 -1.85
    end
  end
  group inner rot 14 0 -37
    group motion spin 0 -13 0
      orb mars red 0.72 0.72 0.72 at 2.87 0 1.32
      orb moon gem 0.38 0.38 0.38 at -2.9 0 -1.26
    end
  end
end
