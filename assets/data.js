/* ============================================================
 * 数据基准
 * 运动 MET：依据 Ainsworth《Compendium of Physical Activities》
 *   2011/2024 版、T/CSSS 002—2023《健康成年人身体活动能量消耗参考值》
 *   及国内抗阻训练实测研究（中国运动医学杂志, 2019,36(5):364-371）。
 * 食物热量：以《中国食物成分表（标准版·第 6 版）》每 100g 可食部为准，
 *   USDA FoodData Central 补充；单位 kcal/100g，宏量单位 g/100g。
 * 系数：蛋白质 4、脂肪 9、碳水 4、膳食纤维 2、酒精 7 kcal/g。
 * ============================================================ */

/* ---------- 运动库（MET 值） ---------- */
const EXERCISE_DB = [
  // 有氧
  { id: 'wlk30',  name: '散步/慢走（3.2 km/h）', category: '有氧', met: 3.0, note: '低强度，平地慢走' },
  { id: 'wlk48',  name: '快走（5.6 km/h）',     category: '有氧', met: 4.3, note: '中等强度' },
  { id: 'run8',   name: '慢跑（8 km/h）',       category: '有氧', met: 8.2, note: '高强度' },
  { id: 'run10',  name: '跑步（10 km/h）',       category: '有氧', met: 9.6, note: '高强度' },
  { id: 'bike4',  name: '休闲骑行（<16 km/h）',  category: '有氧', met: 4.0, note: '中等强度' },
  { id: 'bike68', name: '中等强度骑行',          category: '有氧', met: 6.8, note: '高强度' },
  { id: 'rope',   name: '跳绳（单摇 100–130 次/分）', category: '有氧', met: 10.2, note: '高强度' },
  { id: 'swim6',  name: '游泳（中等强度）',      category: '有氧', met: 6.0, note: '高强度' },
  { id: 'aerob',  name: '健美操（初级）',        category: '有氧', met: 7.6, note: '高强度' },
  { id: 'gymm',   name: '广播体操（第九套）',    category: '有氧', met: 5.1, note: '中等强度' },
  { id: 'square', name: '广场舞',                category: '有氧', met: 4.5, note: '中等强度' },
  { id: 'taiji',  name: '太极拳',                category: '有氧', met: 4.0, note: '中等强度' },
  { id: 'baduan', name: '八段锦',                category: '有氧', met: 3.5, note: '低—中等强度' },

  // 力量（抗阻）
  { id: 'rt35',  name: '自由重量/器械训练（轻—中等，多动作 8–15RM）', category: '力量', met: 3.5, note: '组间有休息；汇编 3.0–3.5 MET' },
  { id: 'rt50',  name: '深蹲/硬拉等复合动作训练',                     category: '力量', met: 5.0, note: '复合动作，汇编 5.0 MET' },
  { id: 'rt60',  name: '大强度健美/力量举训练',                       category: '力量', met: 6.0, note: '高强度，汇编 6.0 MET' },
  { id: 'rtcirc', name: '循环训练（短间歇、高次数）',                  category: '力量', met: 6.0, note: '循环类 5.8–7.5 MET' },

  // 柔韧/其他
  { id: 'flex',  name: '拉伸/柔韧练习', category: '柔韧', met: 2.3, note: '低强度' },
  { id: 'yoga',  name: '瑜伽（一般流）', category: '柔韧', met: 3.0, note: '低—中等强度' },
];

/* ---------- 食物库（每 100g 可食部） ----------
 * state: 生=生重原料；熟=烹调后熟重；包装=按标签
 * kcal/protein/fat/carb 为每 100g 数值 */
const FOOD_DB = [
  // 主食
  { id: 'rice-cooked', name: '米饭（熟）',       category: '主食', state: '熟', kcal: 130, protein: 2.6, fat: 0.3, carb: 25.9, note: '熟重' },
  { id: 'rice-raw',    name: '大米（生）',       category: '主食', state: '生', kcal: 365, protein: 7.4, fat: 0.8, carb: 77.2, note: '生重，勿与熟饭混用' },
  { id: 'mantou',      name: '馒头（熟）',       category: '主食', state: '熟', kcal: 223, protein: 7.0, fat: 1.1, carb: 47.0, note: '熟重' },
  { id: 'noodle-cook', name: '面条（煮）',        category: '主食', state: '熟', kcal: 110, protein: 3.5, fat: 0.1, carb: 24.2, note: '熟重' },
  { id: 'noodle-dry',  name: '面条（干）',       category: '主食', state: '生', kcal: 371, protein: 12.0, fat: 1.5, carb: 75.0, note: '干重' },
  { id: 'oat-dry',     name: '燕麦片（干）',    category: '主食', state: '生', kcal: 379, protein: 15.0, fat: 6.7, carb: 61.0, note: '干重' },
  { id: 'oat-cook',    name: '燕麦粥（水煮）',  category: '主食', state: '熟', kcal: 71, protein: 2.5, fat: 1.5, carb: 12.0, note: '熟重' },
  { id: 'corn',        name: '玉米（鲜）',      category: '主食', state: '生', kcal: 112, protein: 4.0, fat: 1.2, carb: 22.8, note: '鲜穗可食部' },
  { id: 'sweetpotato', name: '红薯（生）',       category: '主食', state: '生', kcal: 86, protein: 1.6, fat: 0.1, carb: 20.1, note: '生重' },
  { id: 'potato',      name: '土豆（生）',       category: '主食', state: '生', kcal: 77, protein: 2.0, fat: 0.2, carb: 17.2, note: '生重' },
  { id: 'bread-whole', name: '全麦面包',        category: '主食', state: '包装', kcal: 246, protein: 13.0, fat: 3.2, carb: 41.0, note: '以包装标签为准' },

  // 肉蛋水产
  { id: 'egg',      name: '鸡蛋（煮）',     category: '肉蛋水产', state: '熟', kcal: 144, protein: 13.3, fat: 8.8, carb: 2.8, note: '整蛋' },
  { id: 'chicken-raw', name: '鸡胸肉（生）', category: '肉蛋水产', state: '生', kcal: 133, protein: 19.4, fat: 5.0, carb: 2.5, note: '生重' },
  { id: 'chicken-cook', name: '鸡胸肉（水煮熟）', category: '肉蛋水产', state: '熟', kcal: 165, protein: 31.0, fat: 3.6, carb: 0.0, note: '熟重，失水后密度升高' },
  { id: 'beef-lean', name: '瘦牛肉（生）',  category: '肉蛋水产', state: '生', kcal: 106, protein: 20.2, fat: 2.3, carb: 1.2, note: '生重' },
  { id: 'pork-loin', name: '猪里脊（生）',  category: '肉蛋水产', state: '生', kcal: 155, protein: 20.2, fat: 7.9, carb: 0.7, note: '生重' },
  { id: 'pork-belly', name: '五花肉（生）', category: '肉蛋水产', state: '生', kcal: 395, protein: 13.2, fat: 37.0, carb: 2.4, note: '高脂' },
  { id: 'shrimp',   name: '虾仁（生）',     category: '肉蛋水产', state: '生', kcal: 93, protein: 18.6, fat: 0.8, carb: 2.8, note: '生重' },
  { id: 'salmon',   name: '三文鱼（生）',   category: '肉蛋水产', state: '生', kcal: 208, protein: 20.4, fat: 13.0, carb: 0.0, note: '生重' },
  { id: 'hairtail', name: '带鱼（生）',     category: '肉蛋水产', state: '生', kcal: 127, protein: 17.7, fat: 4.9, carb: 3.1, note: '生重' },
  { id: 'tofu',     name: '北豆腐',         category: '豆制品', state: '生', kcal: 98, protein: 12.2, fat: 4.8, carb: 1.5, note: '' },
  { id: 'soymilk',  name: '无糖豆浆',       category: '豆制品', state: '生', kcal: 31, protein: 3.0, fat: 1.6, carb: 1.2, note: '' },

  // 奶/坚果
  { id: 'milk-whole', name: '全脂牛奶',   category: '奶坚果', state: '包装', kcal: 54, protein: 3.0, fat: 3.2, carb: 3.4, note: '以包装标签为准' },
  { id: 'milk-skim', name: '脱脂牛奶',   category: '奶坚果', state: '包装', kcal: 33, protein: 3.4, fat: 0.1, carb: 5.0, note: '以包装标签为准' },
  { id: 'yogurt',    name: '无糖酸奶',   category: '奶坚果', state: '包装', kcal: 72, protein: 3.5, fat: 2.7, carb: 9.3, note: '以包装标签为准' },
  { id: 'peanut',    name: '花生（生）', category: '奶坚果', state: '生', kcal: 567, protein: 24.8, fat: 44.3, carb: 21.7, note: '高脂，注意份量' },
  { id: 'walnut',    name: '核桃（干）', category: '奶坚果', state: '生', kcal: 654, protein: 15.2, fat: 65.2, carb: 13.7, note: '高脂，注意份量' },

  // 蔬果
  { id: 'apple',  name: '苹果',     category: '蔬果', state: '生', kcal: 52, protein: 0.2, fat: 0.2, carb: 13.5, note: '可食部' },
  { id: 'banana', name: '香蕉',     category: '蔬果', state: '生', kcal: 93, protein: 1.4, fat: 0.2, carb: 22.0, note: '可食部' },
  { id: 'orange', name: '橙子',     category: '蔬果', state: '生', kcal: 48, protein: 0.8, fat: 0.2, carb: 11.1, note: '可食部' },
  { id: 'broccoli', name: '西兰花', category: '蔬果', state: '生', kcal: 36, protein: 4.1, fat: 0.6, carb: 4.3, note: '' },
  { id: 'spinach', name: '菠菜',    category: '蔬果', state: '生', kcal: 28, protein: 2.6, fat: 0.3, carb: 4.5, note: '' },
  { id: 'cucumber', name: '黄瓜',   category: '蔬果', state: '生', kcal: 16, protein: 0.8, fat: 0.2, carb: 2.9, note: '' },
  { id: 'tomato', name: '番茄',      category: '蔬果', state: '生', kcal: 20, protein: 0.9, fat: 0.2, carb: 4.0, note: '' },
  { id: 'lettuce', name: '生菜',    category: '蔬果', state: '生', kcal: 15, protein: 1.4, fat: 0.2, carb: 2.0, note: '' },

  // 油糖/饮品
  { id: 'oil',    name: '植物油',     category: '油糖饮品', state: '生', kcal: 899, protein: 0.0, fat: 99.9, carb: 0.0, note: '按烹调用油克重计入' },
  { id: 'sugar',  name: '白砂糖',   category: '油糖饮品', state: '生', kcal: 400, protein: 0.0, fat: 0.0, carb: 99.9, note: '' },
  { id: 'honey',  name: '蜂蜜',     category: '油糖饮品', state: '生', kcal: 321, protein: 0.4, fat: 1.9, carb: 75.6, note: '' },
  { id: 'cola',   name: '可乐',      category: '油糖饮品', state: '包装', kcal: 43, protein: 0.0, fat: 0.0, carb: 10.8, note: '以包装标签为准' },
  { id: 'beer',   name: '啤酒',      category: '油糖饮品', state: '包装', kcal: 32, protein: 0.4, fat: 0.0, carb: 3.1, note: '含酒精 7 kcal/g' },
];

/* 餐次 */
const MEALS = ['早餐', '午餐', '晚餐', '加餐'];
