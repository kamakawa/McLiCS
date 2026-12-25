const BASE_PARAMS = {
  Nx: {
    category: "grid",
    options: [],
    texts: {
      en: {
        short: "Number of lattice points on x.",
        long: "Controls the system size along x. Must be a positive integer.",
      },
      "pt-BR": {
        short: "Número de pontos no eixo x.",
        long: "Controla o tamanho do sistema na direção x. Deve ser um inteiro positivo.",
      },
      es: {
        short: "Número de puntos en el eje x.",
        long: "Controla el tamaño del sistema en la dirección x. Debe ser un entero positivo.",
      },
      fr: {
        short: "Nombre de points sur l'axe x.",
        long: "Contrôle la taille du système selon x. Doit être un entier positif.",
      },
      ja: {
        short: "x方向の格子点数。",
        long: "x方向の系のサイズを制御します。正の整数である必要があります。",
      },
      zh: {
        short: "x 方向的晶格点数量。",
        long: "控制系统在 x 方向上的大小。必须为正整数。",
      },
    },
  },

  Ny: {
    category: "grid",
    options: [],
    texts: {
      en: {
        short: "Number of lattice points on y.",
        long: "Controls the system size along y. Must be a positive integer.",
      },
      "pt-BR": {
        short: "Número de pontos no eixo y.",
        long: "Controla o tamanho do sistema na direção y. Deve ser um inteiro positivo.",
      },
      es: {
        short: "Número de puntos en el eje y.",
        long: "Controla el tamaño del sistema en la dirección y. Debe ser un entero positivo.",
      },
      fr: {
        short: "Nombre de points sur l'axe y.",
        long: "Contrôle la taille du système selon y. Doit être un entier positif.",
      },
      ja: {
        short: "y方向の格子点数。",
        long: "y方向の系のサイズを制御します。正の整数である必要があります。",
      },
      zh: {
        short: "y 方向的晶格点数量。",
        long: "控制系统在 y 方向上的大小。必须为正整数。",
      },
    },
  },

  Nz: {
    category: "grid",
    options: [],
    texts: {
      en: {
        short: "Number of lattice points on z.",
        long: "Controls the system size along z. Must be a positive integer.",
      },
      "pt-BR": {
        short: "Número de pontos no eixo z.",
        long: "Controla o tamanho do sistema na direção z. Deve ser um inteiro positivo.",
      },
      es: {
        short: "Número de puntos en el eje z.",
        long: "Controla el tamaño del sistema en la dirección z. Debe ser un entero positivo.",
      },
      fr: {
        short: "Nombre de points sur l'axe z.",
        long: "Contrôle la taille du système selon z. Doit être un entier positif.",
      },
      ja: {
        short: "z方向の格子点数。",
        long: "z方向の系のサイズを制御します。正の整数である必要があります。",
      },
      zh: {
        short: "z 方向的晶格点数量。",
        long: "控制系统在 z 方向上的大小。必须为正整数。",
      },
    },
  },

  MCS: {
    category: "monteCarlo",
    options: [],
    texts: {
      en: {
        short: "Measurement Monte Carlo steps.",
        long: "Number of Monte Carlo steps used for measurement. Must be a positive integer.",
      },
      "pt-BR": {
        short: "Passos de Monte Carlo para medição.",
        long: "Número de passos de Monte Carlo usados para medir os resultados. Deve ser um inteiro positivo.",
      },
      es: {
        short: "Pasos de Monte Carlo para medición.",
        long: "Número de pasos de Monte Carlo usados para medir los resultados. Debe ser un entero positivo.",
      },
      fr: {
        short: "Pas de Monte Carlo pour la mesure.",
        long: "Nombre de pas de Monte Carlo utilisés pour mesurer les résultats. Doit être un entier positif.",
      },
      ja: {
        short: "測定用のモンテカルロステップ数。",
        long: "結果の測定に使用するモンテカルロステップ数です。正の整数である必要があります。",
      },
      zh: {
        short: "用于测量的蒙特卡洛步数。",
        long: "用于测量结果的蒙特卡洛步数。必须为正整数。",
      },
    },
  },

  MCT: {
    category: "monteCarlo",
    options: [],
    texts: {
      en: {
        short: "Thermalization Monte Carlo steps.",
        long: "Number of Monte Carlo steps used to stabilize the system before measurement. Must be a positive integer.",
      },
      "pt-BR": {
        short: "Passos de Monte Carlo para termalização.",
        long: "Número de passos de Monte Carlo usados para estabilizar o sistema antes da medição. Deve ser um inteiro positivo.",
      },
      es: {
        short: "Pasos de Monte Carlo para termalización.",
        long: "Número de pasos de Monte Carlo usados para estabilizar el sistema antes de la medición. Debe ser un entero positivo.",
      },
      fr: {
        short: "Pas de Monte Carlo pour la thermalisation.",
        long: "Nombre de pas de Monte Carlo utilisés pour stabiliser le système avant la mesure. Doit être un entier positif.",
      },
      ja: {
        short: "熱化用のモンテカルロステップ数。",
        long: "測定前に系を安定化させるためのモンテカルロステップ数です。正の整数である必要があります。",
      },
      zh: {
        short: "用于热化的蒙特卡洛步数。",
        long: "用于在测量前稳定系统的蒙特卡洛步数。必须为正整数。",
      },
    },
  },

  fn: {
    category: "monteCarlo",
    options: [],
    texts: {
      en: {
        short: "Number of output snapshots / files.",
        long: "In the backend, this controls how many outputs are written during evolution. Must be a positive integer.",
      },
      "pt-BR": {
        short: "Quantidade de saídas / arquivos.",
        long: "No backend, controla quantas saídas são gravadas durante a evolução. Deve ser um inteiro positivo.",
      },
      es: {
        short: "Cantidad de salidas / archivos.",
        long: "En el backend, controla cuántas salidas se escriben durante la evolución. Debe ser un entero positivo.",
      },
      fr: {
        short: "Nombre de sorties / fichiers.",
        long: "Dans le backend, contrôle combien de sorties sont écrites pendant l'évolution. Doit être un entier positif.",
      },
      ja: {
        short: "出力スナップショット / ファイル数。",
        long: "バックエンドで進化中に書き出される出力数を制御します。正の整数である必要があります。",
      },
      zh: {
        short: "输出快照 / 文件数量。",
        long: "在后端中，它控制演化过程中写出的输出数量。必须为正整数。",
      },
    },
  },

  Ti: {
    category: "temperature",
    options: [],
    texts: {
      en: {
        short: "Initial temperature.",
        long: "First temperature of the sweep. Must be numeric.",
      },
      "pt-BR": {
        short: "Temperatura inicial.",
        long: "Primeira temperatura da varredura. Deve ser numérica.",
      },
      es: {
        short: "Temperatura inicial.",
        long: "Primera temperatura del barrido. Debe ser numérica.",
      },
      fr: {
        short: "Température initiale.",
        long: "Première température du balayage. Doit être numérique.",
      },
      ja: {
        short: "初期温度。",
        long: "温度走査の最初の温度です。数値である必要があります。",
      },
      zh: {
        short: "初始温度。",
        long: "温度扫描中的第一个温度。必须为数值。",
      },
    },
  },

  Tf: {
    category: "temperature",
    options: [],
    texts: {
      en: {
        short: "Final temperature.",
        long: "Last temperature of the sweep. Must be numeric.",
      },
      "pt-BR": {
        short: "Temperatura final.",
        long: "Última temperatura da varredura. Deve ser numérica.",
      },
      es: {
        short: "Temperatura final.",
        long: "Última temperatura del barrido. Debe ser numérica.",
      },
      fr: {
        short: "Température finale.",
        long: "Dernière température du balayage. Doit être numérique.",
      },
      ja: {
        short: "最終温度。",
        long: "温度走査の最後の温度です。数値である必要があります。",
      },
      zh: {
        short: "最终温度。",
        long: "温度扫描中的最后一个温度。必须为数值。",
      },
    },
  },

  dT: {
    category: "temperature",
    options: [],
    texts: {
      en: {
        short: "Temperature step.",
        long: "Temperature change between steps. Can be positive or negative.",
      },
      "pt-BR": {
        short: "Passo de temperatura.",
        long: "Variação de temperatura entre etapas. Pode ser positiva ou negativa.",
      },
      es: {
        short: "Paso de temperatura.",
        long: "Cambio de temperatura entre etapas. Puede ser positivo o negativo.",
      },
      fr: {
        short: "Pas de température.",
        long: "Variation de température entre les étapes. Peut être positive ou négative.",
      },
      ja: {
        short: "温度ステップ。",
        long: "各ステップ間の温度変化です。正または負の値を取れます。",
      },
      zh: {
        short: "温度步长。",
        long: "各步骤之间的温度变化。可以为正或负。",
      },
    },
  },

  potential: {
    category: "potential",
    options: ["ll", "ghrl", "pear"],
    texts: {
      en: {
        short: "System potential model.",
        long: "The backend accepts LL, GHRL and pear. LL also accepts lebwohl-lasher and GHRL also accepts gruhn-hess as aliases.",
      },
      "pt-BR": {
        short: "Modelo de potencial do sistema.",
        long: "O backend aceita LL, GHRL e pear. LL também aceita o alias lebwohl-lasher e GHRL também aceita gruhn-hess.",
      },
      es: {
        short: "Modelo de potencial del sistema.",
        long: "El backend acepta LL, GHRL y pear. LL también acepta el alias lebwohl-lasher y GHRL también acepta gruhn-hess.",
      },
      fr: {
        short: "Modèle de potentiel du système.",
        long: "Le backend accepte LL, GHRL et pear. LL accepte aussi l'alias lebwohl-lasher et GHRL accepte aussi gruhn-hess.",
      },
      ja: {
        short: "系のポテンシャルモデル。",
        long: "バックエンドは LL、GHRL、pear を受け付けます。LL は lebwohl-lasher、GHRL は gruhn-hess の別名も受け付けます。",
      },
      zh: {
        short: "系统势模型。",
        long: "后端接受 LL、GHRL 和 pear。LL 也接受别名 lebwohl-lasher，GHRL 也接受别名 gruhn-hess。",
      },
    },
  },

  p0: {
    category: "potential",
    options: [],
    texts: {
      en: {
        short: "Physical parameter related to chirality.",
        long: "Used mainly in cholesteric setups and some potentials. Must be numeric.",
      },
      "pt-BR": {
        short: "Parâmetro físico relacionado à quiralidade.",
        long: "Usado principalmente em configurações colestéricas e em alguns potenciais. Deve ser numérico.",
      },
      es: {
        short: "Parámetro físico relacionado con la quiralidad.",
        long: "Se usa principalmente en configuraciones colestéricas y en algunos potenciales. Debe ser numérico.",
      },
      fr: {
        short: "Paramètre physique lié à la chiralité.",
        long: "Utilisé principalement dans les configurations cholestériques et dans certains potentiels. Doit être numérique.",
      },
      ja: {
        short: "キラリティに関連する物理パラメータ。",
        long: "主にコレステリック設定や一部のポテンシャルで使用されます。数値である必要があります。",
      },
      zh: {
        short: "与手性相关的物理参数。",
        long: "主要用于胆甾相配置和某些势模型中。必须为数值。",
      },
    },
  },

  k11: {
    category: "potential",
    options: [],
    texts: {
      en: {
        short: "Splay elastic constant.",
        long: "Must be numeric.",
      },
      "pt-BR": {
        short: "Constante elástica de splay.",
        long: "Deve ser numérica.",
      },
      es: {
        short: "Constante elástica de splay.",
        long: "Debe ser numérica.",
      },
      fr: {
        short: "Constante élastique de splay.",
        long: "Doit être numérique.",
      },
      ja: {
        short: "スプレー弾性定数。",
        long: "数値である必要があります。",
      },
      zh: {
        short: "展曲弹性常数。",
        long: "必须为数值。",
      },
    },
  },

  k22: {
    category: "potential",
    options: [],
    texts: {
      en: {
        short: "Twist elastic constant.",
        long: "Must be numeric.",
      },
      "pt-BR": {
        short: "Constante elástica de twist.",
        long: "Deve ser numérica.",
      },
      es: {
        short: "Constante elástica de twist.",
        long: "Debe ser numérica.",
      },
      fr: {
        short: "Constante élastique de twist.",
        long: "Doit être numérique.",
      },
      ja: {
        short: "ツイスト弾性定数。",
        long: "数値である必要があります。",
      },
      zh: {
        short: "扭转弹性常数。",
        long: "必须为数值。",
      },
    },
  },

  k33: {
    category: "potential",
    options: [],
    texts: {
      en: {
        short: "Bend elastic constant.",
        long: "Must be numeric.",
      },
      "pt-BR": {
        short: "Constante elástica de bend.",
        long: "Deve ser numérica.",
      },
      es: {
        short: "Constante elástica de bend.",
        long: "Debe ser numérica.",
      },
      fr: {
        short: "Constante élastique de bend.",
        long: "Doit être numérique.",
      },
      ja: {
        short: "ベンド弾性定数。",
        long: "数値である必要があります。",
      },
      zh: {
        short: "弯曲弹性常数。",
        long: "必须为数值。",
      },
    },
  },

  ic: {
    category: "init",
    options: ["random", "homogeneous", "ic_file", "cholesteric"],
    texts: {
      en: {
        short: "Initial condition.",
        long: "The backend accepts random, homogeneous, ic_file and cholesteric.",
      },
      "pt-BR": {
        short: "Condição inicial.",
        long: "O backend aceita random, homogeneous, ic_file e cholesteric.",
      },
      es: {
        short: "Condición inicial.",
        long: "El backend acepta random, homogeneous, ic_file y cholesteric.",
      },
      fr: {
        short: "Condition initiale.",
        long: "Le backend accepte random, homogeneous, ic_file et cholesteric.",
      },
      ja: {
        short: "初期条件。",
        long: "バックエンドは random、homogeneous、ic_file、cholesteric を受け付けます。",
      },
      zh: {
        short: "初始条件。",
        long: "后端接受 random、homogeneous、ic_file 和 cholesteric。",
      },
    },
  },

  evol: {
    category: "init",
    options: ["thermal", "step", "quench", "electric"],
    texts: {
      en: {
        short: "Simulation evolution mode.",
        long: "The backend accepts thermal, step, quench and electric.",
      },
      "pt-BR": {
        short: "Modo de evolução da simulação.",
        long: "O backend aceita thermal, step, quench e electric.",
      },
      es: {
        short: "Modo de evolución de la simulación.",
        long: "El backend acepta thermal, step, quench y electric.",
      },
      fr: {
        short: "Mode d'évolution de la simulation.",
        long: "Le backend accepte thermal, step, quench et electric.",
      },
      ja: {
        short: "シミュレーションの進化モード。",
        long: "バックエンドは thermal、step、quench、electric を受け付けます。",
      },
      zh: {
        short: "模拟演化模式。",
        long: "后端接受 thermal、step、quench 和 electric。",
      },
    },
  },

  geometry: {
    category: "geometry",
    options: ["bulk", "slab", "sphere", "custom"],
    texts: {
      en: {
        short: "Domain geometry.",
        long: "The backend accepts bulk, slab, sphere and custom.",
      },
      "pt-BR": {
        short: "Geometria do domínio.",
        long: "O backend aceita bulk, slab, sphere e custom.",
      },
      es: {
        short: "Geometría del dominio.",
        long: "El backend acepta bulk, slab, sphere y custom.",
      },
      fr: {
        short: "Géométrie du domaine.",
        long: "Le backend accepte bulk, slab, sphere et custom.",
      },
      ja: {
        short: "領域の幾何形状。",
        long: "バックエンドは bulk、slab、sphere、custom を受け付けます。",
      },
      zh: {
        short: "区域几何形状。",
        long: "后端接受 bulk、slab、sphere 和 custom。",
      },
    },
  },

  boundary_file: {
    category: "geometry",
    options: [],
    texts: {
      en: {
        short: "Custom geometry file.",
        long: "Used when geometry is custom. In that case, the file should be provided.",
      },
      "pt-BR": {
        short: "Arquivo de geometria personalizada.",
        long: "Usado quando geometry é custom. Nesse caso, o arquivo deve ser informado.",
      },
      es: {
        short: "Archivo de geometría personalizada.",
        long: "Se usa cuando geometry es custom. En ese caso, debe informarse el archivo.",
      },
      fr: {
        short: "Fichier de géométrie personnalisée.",
        long: "Utilisé lorsque geometry vaut custom. Dans ce cas, le fichier doit être fourni.",
      },
      ja: {
        short: "カスタム形状ファイル。",
        long: "geometry が custom のときに使用します。その場合、このファイルを指定する必要があります。",
      },
      zh: {
        short: "自定义几何文件。",
        long: "当 geometry 为 custom 时使用。在这种情况下必须提供该文件。",
      },
    },
  },

  xbound: {
    category: "geometry",
    options: ["free", "periodic"],
    texts: {
      en: {
        short: "Boundary on x.",
        long: "The backend only accepts free and periodic.",
      },
      "pt-BR": {
        short: "Contorno no eixo x.",
        long: "O backend aceita apenas free e periodic.",
      },
      es: {
        short: "Contorno en el eje x.",
        long: "El backend solo acepta free y periodic.",
      },
      fr: {
        short: "Condition aux limites sur x.",
        long: "Le backend accepte uniquement free et periodic.",
      },
      ja: {
        short: "x軸方向の境界条件。",
        long: "バックエンドは free と periodic のみ受け付けます。",
      },
      zh: {
        short: "x 方向边界条件。",
        long: "后端只接受 free 和 periodic。",
      },
    },
  },

  ybound: {
    category: "geometry",
    options: ["free", "periodic"],
    texts: {
      en: {
        short: "Boundary on y.",
        long: "The backend only accepts free and periodic.",
      },
      "pt-BR": {
        short: "Contorno no eixo y.",
        long: "O backend aceita apenas free e periodic.",
      },
      es: {
        short: "Contorno en el eje y.",
        long: "El backend solo acepta free y periodic.",
      },
      fr: {
        short: "Condition aux limites sur y.",
        long: "Le backend accepte uniquement free et periodic.",
      },
      ja: {
        short: "y軸方向の境界条件。",
        long: "バックエンドは free と periodic のみ受け付けます。",
      },
      zh: {
        short: "y 方向边界条件。",
        long: "后端只接受 free 和 periodic。",
      },
    },
  },

  zbound: {
    category: "geometry",
    options: ["free", "periodic"],
    texts: {
      en: {
        short: "Boundary on z.",
        long: "The backend only accepts free and periodic.",
      },
      "pt-BR": {
        short: "Contorno no eixo z.",
        long: "O backend aceita apenas free e periodic.",
      },
      es: {
        short: "Contorno en el eje z.",
        long: "El backend solo acepta free y periodic.",
      },
      fr: {
        short: "Condition aux limites sur z.",
        long: "Le backend accepte uniquement free et periodic.",
      },
      ja: {
        short: "z軸方向の境界条件。",
        long: "バックエンドは free と periodic のみ受け付けます。",
      },
      zh: {
        short: "z 方向边界条件。",
        long: "后端只接受 free 和 periodic。",
      },
    },
  },

  anchoring_type: {
    category: "anchoring",
    options: [
      "rp",
      "rp_tangent",
      "fg",
      "homeotropic",
      "rp_ghrl",
      "fg_ghrl",
      "homeotropic_ghrl",
    ],
    texts: {
      en: {
        short: "Surface anchoring type.",
        long: "The backend accepts rp, rp_tangent, fg, homeotropic, rp_ghrl, fg_ghrl and homeotropic_ghrl.",
      },
      "pt-BR": {
        short: "Tipo de ancoragem da superfície.",
        long: "O backend aceita rp, rp_tangent, fg, homeotropic, rp_ghrl, fg_ghrl e homeotropic_ghrl.",
      },
      es: {
        short: "Tipo de anclaje de la superficie.",
        long: "El backend acepta rp, rp_tangent, fg, homeotropic, rp_ghrl, fg_ghrl y homeotropic_ghrl.",
      },
      fr: {
        short: "Type d'ancrage de la surface.",
        long: "Le backend accepte rp, rp_tangent, fg, homeotropic, rp_ghrl, fg_ghrl et homeotropic_ghrl.",
      },
      ja: {
        short: "表面アンカリングの種類。",
        long: "バックエンドは rp、rp_tangent、fg、homeotropic、rp_ghrl、fg_ghrl、homeotropic_ghrl を受け付けます。",
      },
      zh: {
        short: "表面锚定类型。",
        long: "后端接受 rp、rp_tangent、fg、homeotropic、rp_ghrl、fg_ghrl 和 homeotropic_ghrl。",
      },
    },
  },

  W: {
    category: "anchoring",
    options: [],
    texts: {
      en: {
        short: "Anchoring strength.",
        long: "Required for every anchoring entry. Must be numeric.",
      },
      "pt-BR": {
        short: "Força da ancoragem.",
        long: "Obrigatória para qualquer ancoragem cadastrada. Deve ser numérica.",
      },
      es: {
        short: "Fuerza del anclaje.",
        long: "Obligatoria para cualquier anclaje registrado. Debe ser numérica.",
      },
      fr: {
        short: "Force d'ancrage.",
        long: "Obligatoire pour toute entrée d'ancrage. Doit être numérique.",
      },
      ja: {
        short: "アンカリング強度。",
        long: "すべてのアンカリング設定で必須です。数値である必要があります。",
      },
      zh: {
        short: "锚定强度。",
        long: "每个锚定条目都必须提供。必须为数值。",
      },
    },
  },

  phi_s: {
    category: "anchoring",
    options: [],
    texts: {
      en: {
        short: "Surface azimuthal angle.",
        long: "Required for rp, rp_tangent and rp_ghrl. Must be numeric.",
      },
      "pt-BR": {
        short: "Ângulo azimutal da superfície.",
        long: "Obrigatório para rp, rp_tangent e rp_ghrl. Deve ser numérico.",
      },
      es: {
        short: "Ángulo azimutal de la superficie.",
        long: "Obligatorio para rp, rp_tangent y rp_ghrl. Debe ser numérico.",
      },
      fr: {
        short: "Angle azimutal de la surface.",
        long: "Obligatoire pour rp, rp_tangent et rp_ghrl. Doit être numérique.",
      },
      ja: {
        short: "表面の方位角。",
        long: "rp、rp_tangent、rp_ghrl では必須です。数値である必要があります。",
      },
      zh: {
        short: "表面方位角。",
        long: "对于 rp、rp_tangent 和 rp_ghrl 为必填项。必须为数值。",
      },
    },
  },

  theta_s: {
    category: "anchoring",
    options: [],
    texts: {
      en: {
        short: "Surface polar angle.",
        long: "Required for rp, rp_tangent and rp_ghrl. Must be numeric.",
      },
      "pt-BR": {
        short: "Ângulo polar da superfície.",
        long: "Obrigatório para rp, rp_tangent e rp_ghrl. Deve ser numérico.",
      },
      es: {
        short: "Ángulo polar de la superficie.",
        long: "Obligatorio para rp, rp_tangent y rp_ghrl. Debe ser numérico.",
      },
      fr: {
        short: "Angle polaire de la surface.",
        long: "Obligatoire pour rp, rp_tangent et rp_ghrl. Doit être numérique.",
      },
      ja: {
        short: "表面の極角。",
        long: "rp、rp_tangent、rp_ghrl では必須です。数値である必要があります。",
      },
      zh: {
        short: "表面极角。",
        long: "对于 rp、rp_tangent 和 rp_ghrl 为必填项。必须为数值。",
      },
    },
  },
};

// Formato compacto: chave: [categoria, opções, [en, pt-BR, es, fr, ja, zh]].
const COMPACT_LANGS = ["en", "pt-BR", "es", "fr", "ja", "zh"];
const COMPACT_PARAMS = {
  MCQ: ["monteCarlo", [], ["quench mode: steps at Tf before measuring. Empty = same as MCT; 0 measures right after the jump.", "Modo quench: passos em Tf antes de medir. Vazio = igual a MCT; 0 mede logo após o salto.", "Modo quench: pasos en Tf antes de medir. Vacío = igual a MCT; 0 mide justo tras el salto.", "Mode quench : pas à Tf avant la mesure. Vide = MCT ; 0 mesure juste après le saut.", "quench モード: 測定前の Tf でのステップ数。空欄は MCT と同じ、0 は急変直後に測定。", "quench 模式：测量前在 Tf 的步数。留空等于 MCT；0 表示骤变后立即测量。"]],
  first_file: ["monteCarlo", [], ["Number of the first block (step and quench). Useful to continue the numbering of an earlier run.", "Número do primeiro bloco (step e quench). Útil para continuar a numeração de outra execução.", "Número del primer bloque (step y quench). Útil para continuar la numeración de otra ejecución.", "Numéro du premier bloc (step et quench). Utile pour poursuivre la numérotation d'une exécution.", "最初のブロック番号（step と quench）。以前の実行の続き番号に便利です。", "首块编号（step 和 quench），便于延续之前运行的编号。"]],
  seed: ["monteCarlo", [], ["Seed of the random numbers. Runs that differ only in the seed are independent replicas, and can be averaged in Results > Compare.", "Semente dos números aleatórios. Execuções que só diferem na semente são réplicas independentes; a média sai em Resultados > Comparar.", "Semilla de los números aleatorios. Las ejecuciones que solo difieren en la semilla son réplicas; se promedian en Resultados > Comparar.", "Graine des nombres aléatoires. Des exécutions ne différant que par la graine sont des répliques, à moyenner dans Résultats > Comparer.", "乱数のシード。シードのみ異なる実行は独立レプリカで、結果 > 比較 で平均できます。", "随机数种子。仅种子不同的运行是独立副本，可在“结果 > 比较”中取平均。"]],
  A: ["potential", [], ["Nematic coupling of ll and pear. Sets the energy and temperature scale.", "Acoplamento nemático de ll e pear. Define a escala de energia e temperatura.", "Acoplamiento nemático de ll y pear. Define la escala de energía y temperatura.", "Couplage nématique de ll et pear. Fixe l'échelle d'énergie et de température.", "ll と pear のネマチック結合。エネルギーと温度の尺度を決めます。", "ll 和 pear 的向列耦合，决定能量和温度尺度。"]],
  B1: ["potential", [], ["Polar coupling of pear: favours neighbours pointing the same way.", "Acoplamento polar do pear: favorece vizinhos apontando para o mesmo lado.", "Acoplamiento polar de pear: favorece vecinos que apuntan al mismo lado.", "Couplage polaire de pear : favorise des voisins de même sens.", "pear の極性結合。隣同士が同じ向きになるのを好みます。", "pear 的极性耦合，使相邻分子指向一致。"]],
  C: ["potential", [], ["Couples splay to polarization in pear. The sign decides whether molecules point outward or inward.", "Acopla splay e polarização no pear. O sinal decide se as moléculas apontam para fora ou para dentro.", "Acopla splay y polarización en pear. El signo decide si las moléculas apuntan hacia fuera o hacia dentro.", "Couple splay et polarisation dans pear. Le signe décide du sens, vers l'extérieur ou l'intérieur.", "pear のスプレイと分極の結合。符号で外向き・内向きが決まります。", "pear 中展曲与极化的耦合，符号决定分子向外或向内。"]],
  theta_0: ["init", [], ["Polar angle of the initial director, in degrees (0 = z axis).", "Ângulo polar do diretor inicial, em graus (0 = eixo z).", "Ángulo polar del director inicial, en grados (0 = eje z).", "Angle polaire du directeur initial, en degrés (0 = axe z).", "初期配向の極角（度、0 = z 軸）。", "初始指向矢的极角（度，0 = z 轴）。"]],
  phi_0: ["init", [], ["Azimuthal angle of the initial director, in degrees. In a helix, the angle at z = 0.", "Ângulo azimutal do diretor inicial, em graus. Na hélice, o ângulo em z = 0.", "Ángulo azimutal del director inicial, en grados. En una hélice, el ángulo en z = 0.", "Angle azimutal du directeur initial, en degrés. Pour une hélice, l'angle à z = 0.", "初期配向の方位角（度）。らせんでは z = 0 での角度。", "初始指向矢的方位角（度）；螺旋时为 z = 0 处的角度。"]],
  p0_i: ["init", [], ["Pitch of the initial helix, in lattice spacings. Empty or 0 uses p0.", "Passo da hélice inicial, em sítios da rede. Vazio ou 0 usa p0.", "Paso de la hélice inicial, en espaciados de red. Vacío o 0 usa p0.", "Pas de l'hélice initiale, en mailles. Vide ou 0 utilise p0.", "初期らせんのピッチ（格子間隔）。空欄または 0 なら p0。", "初始螺旋的螺距（以晶格间距计）。留空或 0 时使用 p0。"]],
  ic_file: ["init", [], ["CSV with the starting director field. A director_field_*.csv from another run works directly.", "CSV com o campo diretor inicial. Um director_field_*.csv de outra execução serve direto.", "CSV con el campo director inicial. Un director_field_*.csv de otra ejecución sirve directamente.", "CSV du champ directeur initial. Un director_field_*.csv d'une autre exécution convient.", "初期配向場の CSV。他の実行の director_field_*.csv がそのまま使えます。", "初始指向矢场 CSV，可直接使用其他运行的 director_field_*.csv。"]],
  elecX: ["field", [], ["x component of the field direction.", "Componente x da direção do campo.", "Componente x de la dirección del campo.", "Composante x de la direction du champ.", "電場方向の x 成分。", "电场方向的 x 分量。"]],
  elecY: ["field", [], ["y component of the field direction.", "Componente y da direção do campo.", "Componente y de la dirección del campo.", "Composante y de la direction du champ.", "電場方向の y 成分。", "电场方向的 y 分量。"]],
  elecZ: ["field", [], ["z component of the field direction.", "Componente z da direção do campo.", "Componente z de la dirección del campo.", "Composante z de la direction du champ.", "電場方向の z 成分。", "电场方向的 z 分量。"]],
  elecA: ["field", [], ["Dielectric anisotropy. Positive aligns with the field, negative pushes perpendicular to it.", "Anisotropia dielétrica. Positiva alinha com o campo; negativa afasta para a perpendicular.", "Anisotropía dieléctrica. Positiva alinea con el campo; negativa lleva a la perpendicular.", "Anisotropie diélectrique. Positive : aligne avec le champ ; négative : perpendiculaire.", "誘電異方性。正なら電場に平行、負なら垂直。", "介电各向异性。正值沿电场取向，负值垂直于电场。"]],
  elecP: ["field", [], ["Dipolar coupling. Distinguishes n from −n and induces polar order.", "Acoplamento dipolar. Distingue n de −n e induz ordem polar.", "Acoplamiento dipolar. Distingue n de −n e induce orden polar.", "Couplage dipolaire. Distingue n de −n et induit un ordre polaire.", "双極子結合。n と −n を区別し、極性秩序を誘起します。", "偶极耦合，区分 n 与 −n 并诱导极性序。"]],
  Ei: ["field", [], ["Initial field magnitude of the sweep.", "Intensidade inicial do campo na varredura.", "Intensidad inicial del campo en el barrido.", "Intensité initiale du champ.", "掃引の初期電場強度。", "扫描的初始电场强度。"]],
  Ef: ["field", [], ["Final field magnitude of the sweep.", "Intensidade final do campo na varredura.", "Intensidad final del campo en el barrido.", "Intensité finale du champ.", "掃引の最終電場強度。", "扫描的最终电场强度。"]],
  dE: ["field", [], ["Field step. Its sign must lead from Ei to Ef.", "Passo do campo. O sinal deve levar de Ei a Ef.", "Paso del campo. El signo debe llevar de Ei a Ef.", "Pas du champ. Son signe doit mener de Ei à Ef.", "電場の刻み。符号は Ei から Ef に向かう必要があります。", "电场步长，符号须使其从 Ei 到 Ef。"]],
  radial: ["geometry", ["sphere", "cylinder", "both", "none"], ["Adds the radial order Sr (and Pr with pear) to po.dat. Needs a sample centred on the grid.", "Acrescenta a ordem radial Sr (e Pr no pear) ao po.dat. Exige amostra centrada na rede.", "Añade el orden radial Sr (y Pr con pear) a po.dat. Exige una muestra centrada en la red.", "Ajoute l'ordre radial Sr (et Pr avec pear) à po.dat. Exige un échantillon centré.", "放射秩序 Sr（pear では Pr も）を po.dat に追加します。試料は格子中心にある必要があります。", "在 po.dat 中加入径向序 Sr（pear 还有 Pr），要求样品位于网格中心。"]],
};
for (const [key, [category, options, texts]] of Object.entries(COMPACT_PARAMS)) {
  BASE_PARAMS[key] = {
    category,
    options,
    texts: Object.fromEntries(COMPACT_LANGS.map((lang, i) => [lang, { short: texts[i], long: "" }])),
  };
}

const LOCALES = {
  "pt-BR": {
    ui: {
      guideButtonShow: "Guia dos parâmetros",
      guideButtonHide: "Ocultar guia",
      guideTitle: "Guia dos parâmetros",
      guideSub: "Explicações rápidas e opções válidas dos campos configuráveis do backend.",
      shortLabel: "Resumo",
      longLabel: "Explicação",
      categoryLabel: "Categoria",
      optionsLabel: "Opções",
      tooltipMore: "Clique para ver mais",
      tooltipLess: "Clique para recolher",
    },
    sections: {
      grid: "Grade",
      monteCarlo: "Monte Carlo",
      temperature: "Temperatura",
      potential: "Potencial / física",
      init: "Inicialização e evolução",
      geometry: "Geometria e contornos",
      anchoring: "Ancoragem",
      field: "Campo elétrico",
    },
  },

  en: {
    ui: {
      guideButtonShow: "Parameter Guide",
      guideButtonHide: "Hide Guide",
      guideTitle: "Parameter Guide",
      guideSub: "Quick explanations and valid backend options for configurable fields.",
      shortLabel: "Summary",
      longLabel: "Explanation",
      categoryLabel: "Category",
      optionsLabel: "Options",
      tooltipMore: "Click to see more",
      tooltipLess: "Click to collapse",
    },
    sections: {
      grid: "Grid",
      monteCarlo: "Monte Carlo",
      temperature: "Temperature",
      potential: "Potential / physics",
      init: "Initialization & evolution",
      geometry: "Geometry & boundaries",
      anchoring: "Anchoring",
      field: "Electric field",
    },
  },

  es: {
    ui: {
      guideButtonShow: "Guía de parámetros",
      guideButtonHide: "Ocultar guía",
      guideTitle: "Guía de parámetros",
      guideSub: "Explicaciones rápidas y opciones válidas para los campos configurables del backend.",
      shortLabel: "Resumen",
      longLabel: "Explicación",
      categoryLabel: "Categoría",
      optionsLabel: "Opciones",
      tooltipMore: "Haz clic para ver más",
      tooltipLess: "Haz clic para contraer",
    },
    sections: {
      grid: "Malla",
      monteCarlo: "Monte Carlo",
      temperature: "Temperatura",
      potential: "Potencial / física",
      init: "Inicialización y evolución",
      geometry: "Geometría y contornos",
      anchoring: "Anclaje",
      field: "Campo eléctrico",
    },
  },

  fr: {
    ui: {
      guideButtonShow: "Guide des paramètres",
      guideButtonHide: "Masquer le guide",
      guideTitle: "Guide des paramètres",
      guideSub: "Explications rapides et options valides pour les champs configurables du backend.",
      shortLabel: "Résumé",
      longLabel: "Explication",
      categoryLabel: "Catégorie",
      optionsLabel: "Options",
      tooltipMore: "Cliquez pour voir plus",
      tooltipLess: "Cliquez pour réduire",
    },
    sections: {
      grid: "Maille",
      monteCarlo: "Monte Carlo",
      temperature: "Température",
      potential: "Potentiel / physique",
      init: "Initialisation et évolution",
      geometry: "Géométrie et frontières",
      anchoring: "Ancrage",
      field: "Champ électrique",
    },
  },

  ja: {
    ui: {
      guideButtonShow: "パラメータガイド",
      guideButtonHide: "ガイドを隠す",
      guideTitle: "パラメータガイド",
      guideSub: "バックエンドで設定可能な項目の簡単な説明と有効な選択肢です。",
      shortLabel: "概要",
      longLabel: "説明",
      categoryLabel: "カテゴリ",
      optionsLabel: "選択肢",
      tooltipMore: "クリックして詳細を見る",
      tooltipLess: "クリックして閉じる",
    },
    sections: {
      grid: "格子",
      monteCarlo: "モンテカルロ",
      temperature: "温度",
      potential: "ポテンシャル / 物理",
      init: "初期化と進化",
      geometry: "形状と境界条件",
      anchoring: "アンカリング",
      field: "電場",
    },
  },

  zh: {
    ui: {
      guideButtonShow: "参数指南",
      guideButtonHide: "隐藏指南",
      guideTitle: "参数指南",
      guideSub: "后端可配置字段的快速说明和有效选项。",
      shortLabel: "摘要",
      longLabel: "说明",
      categoryLabel: "类别",
      optionsLabel: "选项",
      tooltipMore: "点击查看更多",
      tooltipLess: "点击收起",
    },
    sections: {
      grid: "网格",
      monteCarlo: "蒙特卡洛",
      temperature: "温度",
      potential: "势 / 物理",
      init: "初始化与演化",
      geometry: "几何与边界",
      anchoring: "锚定",
      field: "电场",
    },
  },
};

const SECTION_ORDER = [
  "grid",
  "monteCarlo",
  "temperature",
  "potential",
  "init",
  "geometry",
  "anchoring",
  "field",
];

function normalizeHelpLang(lang) {
  const raw = String(lang || "en").toLowerCase();

  if (raw.startsWith("pt")) return "pt-BR";
  if (raw.startsWith("en")) return "en";
  if (raw.startsWith("es")) return "es";
  if (raw.startsWith("fr")) return "fr";
  if (raw.startsWith("ja")) return "ja";
  if (raw.startsWith("zh")) return "zh";

  return "en";
}

function buildParamsForLocale(lang) {
  const locale = normalizeHelpLang(lang);

  return Object.fromEntries(
    Object.entries(BASE_PARAMS).map(([key, value]) => {
      const localized =
        value.texts[locale] ||
        value.texts.en ||
        value.texts["pt-BR"];

      return [
        key,
        {
          category: value.category,
          short: localized.short,
          long: localized.long,
          options: Array.isArray(value.options) ? value.options : [],
        },
      ];
    })
  );
}

export function getHelpLocale(lang) {
  const key = normalizeHelpLang(lang);
  const localeData = LOCALES[key] || LOCALES.en;

  return {
    ...localeData,
    params: buildParamsForLocale(key),
  };
}

export function getParamHelp(paramKey, lang) {
  const locale = getHelpLocale(lang);
  return locale.params?.[paramKey] || getHelpLocale("en").params?.[paramKey] || null;
}

export function getHelpUi(lang) {
  return getHelpLocale(lang).ui;
}

export function getHelpSections(lang) {
  return getHelpLocale(lang).sections;
}

export function getHelpSectionOrder() {
  return SECTION_ORDER.slice();
}

export function getAllHelpParams(lang) {
  return getHelpLocale(lang).params;
}