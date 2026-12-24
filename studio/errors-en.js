// Keep line markers, IDs and invalid input verbatim. Leave driver errors alone.
function englishError(message){
  const line=message.match(/^L\d+[ \t]+/)?.[0]||'',body=message.slice(line.length);
  const revision=body.match(/^現在の版は (\d+) です。再読してください$/);
  if(revision)return line+'The current revision is '+revision[1]+'. Reload and try again.';
  const fixed={
    'IDが不正です ':'Missing ID.',
    '数値を確認してください （不足）':'Missing number.',
    '数値を確認してください ':'Missing number.',
    '引数を確認してください':'Check the arguments.',
    '乱数の下限が上限を超えています':'The random range starts above its upper bound.',
    '入力は64 KiB以内です':'Input must be 64 KiB or less.',
    '制御文字は使えません':'Control characters are not allowed.',
    '行数の上限を超えました':'Too many lines.',
    '先頭に little 1 が必要です':'Start the file with "little 1".',
    '余分な end または引数':'Unexpected end or extra arguments.',
    'edit は世界直下で対象と変更を指定します':'Use edit at the top level with a target and a change.',
    '同じ個体の edit が重複しています':'Use only one edit per instance.',
    '色は #rrggbb で指定します':'Use #rrggbb for colors.',
    'seed が範囲外です':'The seed is out of range.',
    'sun のYは正の値です':'The Y value for sun must be positive.',
    '視線が垂直か長さ0です':'Move the camera and its target apart horizontally.',
    '反復数が範囲外です':'The repeat count is out of range.',
    '入れ子が深すぎます':'Blocks are nested too deeply.',
    'little 1 が必要です':'Missing "little 1" header.',
    'end が足りません':'Missing end.',
    '参照が深すぎます':'The reference chain is too deep.',
    '展開上限を超えました':'The expanded world exceeds the node limit.',
    '展開が深すぎます':'The expanded world is nested too deeply.',
    '展開後の値が範囲外です':'A value is out of range after expansion.',
    '倍率・距離・周期は正の値です':'Scale, distance and period must be positive.',
    '寸法が不正です':'Invalid dimensions.',
    '三角形の面積が小さすぎます':'The triangle area is too small.',
    '管半径が大きすぎます':'The tube radius must be smaller than the hoop radius.',
    '範囲は正の値です':'The range must be positive.',
    'tint は個別の形にのみ指定できます':'Use tint only on individual shapes.',
    '操作が不正です':'Invalid operation.',
    'code を確認してください':'Check the code field.',
    '一度に1項目、置換は同じIDにしてください':'Change one item at a time. Keep the same ID when replacing it.',
    '追加先はブロックにしてください':'Select a block to add items to.',
    'source か ops の一方が必要です':'Provide exactly one of source or ops.',
    '操作数が範囲外です':'The number of operations is out of range.',
    'WebGL 2 対応ブラウザで開いてください':'Open this page in a browser that supports WebGL 2.'
  };
  if(Object.hasOwn(fixed,body))return line+fixed[body];
  const labels={
    'IDが不正です':'Invalid ID',
    '数値を確認してください':'Invalid number',
    'edit の引数が不正です':'Invalid edit argument',
    '世界直下だけで使えます':'Only allowed at the top level',
    'IDまたは設定が重複しています':'Duplicate ID or setting',
    '引数の数が違います':'Wrong number of arguments for',
    '未知の質感':'Unknown surface type',
    '未知の命令':'Unknown command',
    '不明または重複した指定':'Unknown or duplicate option',
    '循環参照':'Circular reference',
    '未定義の形':'Undefined shape',
    '未定義の材':'Undefined material',
    '編集対象がなくなりました':'Missing edit target',
    '合成倍率が範囲外です':'Combined scale out of range for',
    '指定したIDがありません':'No item with ID'
  };
  for(const key in labels)if(body.startsWith(key+' '))return line+labels[key]+body.slice(key.length);
  return message;
}
