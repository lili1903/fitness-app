const fs = require('fs');
const path = require('path');
const code = fs.readFileSync(path.join(__dirname, '..', 'assets', 'calc.js'), 'utf8');
eval(code + '\n;globalThis.Calc = Calc;');
const C = globalThis.Calc;
let fail = 0;
const t = (name, got, exp) => {
  const ok = Math.abs(got - exp) < 0.05;
  if (!ok) fail++;
  console.log((ok ? 'OK  ' : 'FAIL') + name + ' got=' + got + ' exp=' + exp);
};
t('力量3.5MET 60kg 30min', C.exerciseKcal(3.5, 60, 30), 105);
t('复合5.0MET 75kg 20min', C.exerciseKcal(5.0, 75, 20), 125);
t('高强度6.0MET 80kg 45min', C.exerciseKcal(6.0, 80, 45), 360);
t('米饭熟150g热量', C.scale100(130, 150), 195);
t('蛋白20脂肪10碳水30', C.foodKcal(20, 10, 30), 290);
t('缺体重返回0', C.exerciseKcal(3.5, 0, 30), 0);
t('BMR 女性 26岁 165cm 55kg', C.bmr({ settings: { gender: 'female', age: 26, heightCm: 165, weightKg: 55 } }), 1290);
process.exit(fail ? 1 : 0);
