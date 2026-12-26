// Each prompt has a meaningful alternative. No learner data, scores or network.
export const scenes = {
  a11: ['Im Hostel', 'Wie heißen Sie?', 'Ich heiße Sam.', 'Ich wohne in Bremen.',
    'آنا تعرّفك على موظفة الاستقبال. قل اسمك.', 'Ana introduces you at reception. Give your name.',
    'تسألك عن اسمك، لا عن مدينتك.', 'She asks for your name, not your city.',
    'استبدل سام باسمك واسألها عن اسمها.', 'Use your name and ask hers.', 'Ich heiße Sam. Und Sie?'],
  office: ['Im Bürgeramt', 'Wo wohnen Sie?', 'Ich wohne in Bremen.', 'Ich heiße Sam.',
    'ساعد آنا في تعبئة خانة السكن.', 'Help Ana fill in the place of residence.',
    'كلمة Wo تسأل عن مكان. اختر مدينة.', 'Wo asks about a place. Look for a city.',
    'قل الجملة باسم مدينتك.', 'Say it with your own city.', 'Ich wohne in Berlin.'],
  a12: ['In der Stadt', 'Wie komme ich zum Rathaus?', 'Gehen Sie geradeaus.', 'Es ist schon spät.',
    'دلّ آنا على الطريق إلى البلدية.', 'Give Ana directions to the town hall.',
    'آنا تبحث عن الطريق. جرّب فعل حركة.', 'Ana needs directions. Try a verb of movement.',
    'أضف انعطافًا إلى اليمين.', 'Add a right turn.', 'Gehen Sie geradeaus und dann nach rechts.'],
  a21: ['Am Telefon', 'Passt es Ihnen am Freitag?', 'Ja, um zehn passt es mir.', 'Ich wohne in Bremen.',
    'آنا تنسّق موعدًا. اقترح ساعة.', 'Ana is making an appointment. Offer a time.',
    'ابحث عن ساعة تناسبك. نستخدم um مع الساعة.', 'Look for a time. Use um with the hour.',
    'اقترح الساعة الثانية بدل العاشرة.', 'Offer 2 pm instead of 10 am.', 'Ja, um vierzehn Uhr passt es mir.'],
  a22: ['In Bremen', 'Warum lernst du Deutsch?', 'Weil ich hier arbeiten möchte.', 'Seit zwei Monaten.',
    'أخبر آنا بسبب تعلّمك الألمانية.', 'Tell Ana why you study German.',
    'Warum تسأل عن السبب. ابدأ جوابك بكلمة weil.', 'Warum asks for a reason. Start with weil.',
    'قل إنك تريد الدراسة هنا.', 'Say you want to study here.', 'Weil ich hier studieren möchte.'],
  b11: ['Beim Kennenlernen', 'Ich bin vor Kurzem umgezogen.', 'Wohin bist du gezogen?', 'Herzlichen Glückwunsch zum Geburtstag!',
    'اسأل آنا عن مكان سكنها الجديد.', 'Ask Ana where she moved.',
    'انتقلت آنا إلى مكان جديد. استخدم سؤالًا عن الاتجاه.', 'Ana moved. Ask about the destination.',
    'اسألها متى انتقلت.', 'Ask when she moved.', 'Wann bist du umgezogen?'],
  b12: ['Der neue Plan', 'Was wird geändert?', 'Der Termin wird verschoben.', 'Der Termin war gestern.',
    'وضّح لآنا التغيير بالمبني للمجهول.', 'Describe the change in the passive voice.',
    'ابحث عن wird مع اسم المفعول لإظهار التغيير.', 'Look for wird with a past participle to express the change.',
    'أضف أن الموعد تأجّل إلى الجمعة.', 'Add that it is moving to Friday.', 'Der Termin wird auf Freitag verschoben.'],
  b21: ['Im Team', 'Was spricht gegen mehr Homeoffice?', 'Mir fehlt der direkte Austausch.', 'Die Fahrt zur Arbeit entfällt.',
    'اذكر لآنا تحفّظًا على العمل من المنزل.', 'Tell Ana one drawback of remote work.',
    'السؤال عن عيب. توفير وقت التنقّل ميزة.', 'The question asks for a drawback. Saving travel time is a benefit.',
    'اقترح يومًا مشتركًا في المكتب.', 'Suggest one shared office day.', 'Wir könnten uns mittwochs im Büro treffen.'],
  b22: ['In der Verhandlung', 'Können wir uns darauf einigen?', 'Ja, sofern wir die Kosten teilen.', 'Ich stimme ohne Vorbehalt zu.',
    'وافق على اقتراح آنا بشرط تقاسم التكاليف.', 'Accept on condition that the costs are shared.',
    'الموافقة المطلقة لا تتضمّن شرطًا. ابحث عن sofern.', 'An unconditional yes misses the condition. Look for sofern.',
    'ضع شرطًا يتعلق بموعد التسليم.', 'Set a condition about delivery.', 'Einverstanden, sofern Sie bis Freitag liefern.'],
};

export function pieces(line) {
  const words = line.split(' ');
  return words.map((_, i) => (i + Math.ceil(words.length / 2)) % words.length);
}
export function fits(line, picked, index) {
  const words = line.split(' ');
  return Number.isInteger(index) && index >= 0 && index < words.length &&
    !picked.includes(index) && words[picked.length] === words[index];
}
