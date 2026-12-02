import { SHOPS } from './data.js';

const words = {
  en: {
    home: 'Home & Setup', serve: 'Serve Customers', picnic: 'Picnic Challenge', decorate: 'Decorator Shop', progress: 'NCF Progress',
    heroTag: 'MALDIVES MATH ADVENTURE', heroTitle: 'Your market awaits!', heroLead: 'Make your choices, then open your stall.',
    adventure: 'Adventure', sky: 'Island sky', stall: 'Your stall', shopkeeper: 'Shopkeeper', change: 'Change',
    trackHelp: 'Choose your math level', themeHelp: 'Change the market colors', stallHelp: 'Pick what your shop sells', avatarHelp: 'Choose your character',
    start: 'Open my market stall', chooseTrack: 'Choose your adventure', chooseTheme: 'Choose your island sky', chooseStall: 'Choose your market stall', chooseAvatar: 'Choose your shopkeeper',
    trackSub: 'Pick the math journey that feels right.', themeSub: 'Give your market a new look.', stallSub: 'Where will your shopkeeping story begin?', avatarSub: 'Who will welcome the first customer?', close: 'Close selection',
    question: 'The Question / Order', shelves: 'Select from Shelves', payment: 'Payment & Result', customer: 'Customer', level: 'Level', mission: 'Mission',
    orderPrompt: "Customer's question / order:", curriculum: 'NCF Curriculum Goal:', hint: 'Strategy Hint', hintOne: 'Read the order and decide which operation to use.', hintTwo: 'Work with the numbers in the order one step at a time.', hintAnswer: 'The answer is', hintCount: 'Choose only the requested product and count each tap.',
    toShelves: 'Go to shelves', shelvesTitle: 'Select products from the shelves', step2: 'Step 2 of 3', step3: 'Step 3 of 3', step2of2: 'Step 2 of 2',
    tray: 'Counting tray', selected: 'selected', packed: 'Packed basket', clear: 'Clear basket', emptyBasket: 'Tap a product above to add it to the basket.',
    backQuestion: 'Back to question', toPayment: 'Go to checkout', checkout: 'Checkout', checkoutFull: 'Checkout & calculation',
    selectedItems: 'Selected items:', itemsInBasket: 'items in basket', basketTotal: 'Basket total:', handBasket: 'Hand basket to customer',
    packedIntro: 'You have packed', packedOutro: 'in the basket for', enterAnswer: 'Enter your answer (MVR or quantity):', backShelves: 'Back to shelves', checkAnswer: 'Check answer & complete order',
    picnicTitle: 'Picnic Basket Challenge', picnicLead: 'Choose exactly 3 different items totaling 40–60 MVR.', picnicItems: 'Picnic basket:', total: 'Total:', submitPicnic: 'Submit picnic basket',
    decoratorTitle: 'Island Stall Decorator', decoratorLead: 'Customize your stall with earned coins.', coins: 'MVR coins', equipped: 'Equipped', equip: 'Equip', buy: 'Buy item',
    dashboardTitle: 'Learning progress', dashboardLead: 'Key Stage 1 & 2 mathematics', completed: 'Completed orders', independent: 'Solved independently', hintsUsed: 'Hints used', badges: 'Badges unlocked', badgeTitle: 'Curriculum badges:', noBadges: 'Serve customers to earn badges.',
    noCoins: 'Not enough coins. Serve more customers.', unlocked: 'Unlocked', validNumber: 'Enter a number using the keypad.', wrongAnswer: 'That answer is not correct. Try the calculation again.',
    perfect: 'Shukuriyaa! Perfect order! You earned 25 coins.', basketNeeds: 'Your basket needs exactly', adjustBasket: 'Go back to the shelves to adjust it.',
    picnicSuccess: 'Great picnic basket! You earned 50 coins.', picnicError: 'Choose exactly 3 different items totaling 40–60 MVR.',
    nextCustomer: 'Next customer', remove: 'Remove', myStall: 'My decorated stall', resume: 'Resume your order',
    levelPath: 'Your level path', retryLevel: 'Practice this level', resetProgress: 'Start a new game', resetConfirm: 'Clear saved progress and start a new game?', soundOn: 'Turn sound on', soundOff: 'Turn sound off',
    drawerTitle: 'Cash drawer', drawerPaid: 'Customer paid', drawerPrice: 'Price', drawerChange: 'Change in your tray', giveChange: 'Give this change', clearTray: 'Clear tray',
    tooMuch: 'That is {n} MVR too much. Take a coin or note back.', tooLittle: 'That is {n} MVR too little. Add a little more.', tapMoney: 'Tap notes and coins to count out the change.',
    scaleTitle: 'Market scale', addKg: 'Add 1 kg', removeKg: 'Take off 1 kg', reading: 'The scale reads', perKg: 'per kg',
    slicesTitle: 'Fruit slices', slicesLead: 'Tap the slices the recipe needs.', slicesChosen: 'slices chosen', shareUnits: 'Share the {n} units onto the slices', eachSlice: 'on each slice',
    traysTitle: 'Sharing trays', fillLead: 'Tap a tray to add one, or fill them all at once.', addEach: 'Add one to every tray', shareLead: 'Share the pile out, one round at a time.', dealRound: 'Share one round', pileLeft: 'left in the pile', inEach: 'in each tray', totalCount: 'Total',
    handsOn: 'Hands-on', keypadTab: 'Keypad', useAnswer: 'Use this answer', startAgain: 'Start again', helper: 'Try it with your hands', bronze: 'Bronze', silver: 'Silver', gold: 'Gold'
  },
  es: {
    home: 'Inicio y opciones', serve: 'Atender clientes', picnic: 'Reto de picnic', decorate: 'Decorar puesto', progress: 'Progreso NCF',
    heroTag: 'AVENTURA MATEMÁTICA EN MALDIVAS', heroTitle: '¡Tu mercado te espera!', heroLead: 'Elige tus opciones y abre tu puesto.',
    adventure: 'Aventura', sky: 'Cielo isleño', stall: 'Tu puesto', shopkeeper: 'Vendedor', change: 'Cambiar',
    trackHelp: 'Elige tu nivel de matemáticas', themeHelp: 'Cambia los colores del mercado', stallHelp: 'Elige qué vende tu tienda', avatarHelp: 'Elige tu personaje',
    start: 'Abrir mi puesto', chooseTrack: 'Elige tu aventura', chooseTheme: 'Elige el cielo de tu isla', chooseStall: 'Elige tu puesto', chooseAvatar: 'Elige tu vendedor',
    trackSub: 'Elige la aventura matemática adecuada para ti.', themeSub: 'Dale otro aspecto al mercado.', stallSub: '¿Dónde empezará tu historia?', avatarSub: '¿Quién recibirá al primer cliente?', close: 'Cerrar selección',
    question: 'Pedido', shelves: 'Estantes', payment: 'Pago y resultado', customer: 'Cliente', level: 'Nivel', mission: 'Misión',
    orderPrompt: 'Pregunta o pedido del cliente:', curriculum: 'Objetivo curricular NCF:', hint: 'Pista', hintOne: 'Lee el pedido y decide qué operación necesitas.', hintTwo: 'Usa los números del pedido paso a paso.', hintAnswer: 'La respuesta es', hintCount: 'Elige solo el producto pedido y cuenta cada toque.',
    toShelves: 'Ir a los estantes', shelvesTitle: 'Elige productos de los estantes', step2: 'Paso 2 de 3', step3: 'Paso 3 de 3', step2of2: 'Paso 2 de 2',
    tray: 'Bandeja para contar', selected: 'elegidos', packed: 'Cesta preparada', clear: 'Vaciar cesta', emptyBasket: 'Toca un producto para añadirlo a la cesta.',
    backQuestion: 'Volver al pedido', toPayment: 'Ir a la caja', checkout: 'Caja', checkoutFull: 'Caja y cálculo',
    selectedItems: 'Artículos elegidos:', itemsInBasket: 'en la cesta', basketTotal: 'Total de la cesta:', handBasket: 'Entregar cesta al cliente',
    packedIntro: 'Has preparado', packedOutro: 'en la cesta para', enterAnswer: 'Escribe tu respuesta (MVR o cantidad):', backShelves: 'Volver a estantes', checkAnswer: 'Comprobar y completar pedido',
    picnicTitle: 'Reto de cesta de picnic', picnicLead: 'Elige exactamente 3 artículos distintos por 40–60 MVR.', picnicItems: 'Cesta de picnic:', total: 'Total:', submitPicnic: 'Enviar cesta de picnic',
    decoratorTitle: 'Decorar el puesto', decoratorLead: 'Personaliza tu puesto con monedas ganadas.', coins: 'monedas MVR', equipped: 'Equipado', equip: 'Equipar', buy: 'Comprar',
    dashboardTitle: 'Progreso de aprendizaje', dashboardLead: 'Matemáticas de las etapas 1 y 2', completed: 'Pedidos completados', independent: 'Resueltos sin ayuda', hintsUsed: 'Pistas usadas', badges: 'Insignias ganadas', badgeTitle: 'Insignias curriculares:', noBadges: 'Atiende clientes para ganar insignias.',
    noCoins: 'No hay suficientes monedas. Atiende más clientes.', unlocked: 'Desbloqueado', validNumber: 'Escribe un número con el teclado.', wrongAnswer: 'La respuesta no es correcta. Vuelve a calcular.',
    perfect: '¡Shukuriyaa! Pedido perfecto. Ganaste 25 monedas.', basketNeeds: 'Tu cesta necesita exactamente', adjustBasket: 'Vuelve a los estantes para corregirla.',
    picnicSuccess: '¡Excelente cesta de picnic! Ganaste 50 monedas.', picnicError: 'Elige exactamente 3 artículos distintos por 40–60 MVR.',
    nextCustomer: 'Siguiente cliente', remove: 'Quitar', myStall: 'Mi puesto decorado', resume: 'Continuar pedido',
    levelPath: 'Ruta de niveles', retryLevel: 'Practicar este nivel', resetProgress: 'Empezar de nuevo', resetConfirm: '¿Borrar el progreso guardado y empezar de nuevo?', soundOn: 'Activar sonido', soundOff: 'Silenciar sonido',
    drawerTitle: 'Caja registradora', drawerPaid: 'El cliente pagó', drawerPrice: 'Precio', drawerChange: 'Cambio en tu bandeja', giveChange: 'Dar este cambio', clearTray: 'Vaciar bandeja',
    tooMuch: 'Sobran {n} MVR. Quita una moneda o un billete.', tooLittle: 'Faltan {n} MVR. Añade un poco más.', tapMoney: 'Toca billetes y monedas para contar el cambio.',
    scaleTitle: 'Báscula del mercado', addKg: 'Añadir 1 kg', removeKg: 'Quitar 1 kg', reading: 'La báscula marca', perKg: 'por kg',
    slicesTitle: 'Trozos de fruta', slicesLead: 'Toca los trozos que pide la receta.', slicesChosen: 'trozos elegidos', shareUnits: 'Reparte las {n} unidades en los trozos', eachSlice: 'en cada trozo',
    traysTitle: 'Bandejas para repartir', fillLead: 'Toca una bandeja para añadir uno, o llénalas todas a la vez.', addEach: 'Añadir uno a cada bandeja', shareLead: 'Reparte el montón, una vuelta cada vez.', dealRound: 'Repartir una vuelta', pileLeft: 'quedan en el montón', inEach: 'en cada bandeja', totalCount: 'Total',
    handsOn: 'Con las manos', keypadTab: 'Teclado', useAnswer: 'Usar esta respuesta', startAgain: 'Empezar de nuevo', helper: 'Pruébalo con las manos', bronze: 'Bronce', silver: 'Plata', gold: 'Oro'
  },
  /* NEEDS NATIVE DHIVEHI REVIEW: every string in this block is a draft. */
  dv: {
    home: 'ފުރަތަމަ ސަފްހާ', serve: 'ކަސްޓަމަރުންނަށް ޚިދުމަތް', picnic: 'ޕިކްނިކް ޗެލެންޖް', decorate: 'ފިހާރަ ޒީނަތްތެރިކުރުން', progress: 'ކުރިއެރުން',
    heroTag: 'ދިވެހިރާއްޖޭގެ ހިސާބު ދަތުރު', heroTitle: 'ތިބާގެ ބާޒާރު ތައްޔާރު!', heroLead: 'ޚިޔާރުތައް ހަދާފައި ފިހާރަ ހުޅުވާ.',
    adventure: 'ދަތުރު', sky: 'ރަށުގެ އުޑު', stall: 'ތިބާގެ ފިހާރަ', shopkeeper: 'ފިހާރަވެރިޔާ', change: 'ބަދަލުކުރޭ',
    trackHelp: 'ހިސާބުގެ ފެންވަރު ހޮވާ', themeHelp: 'ބާޒާރުގެ ކުލަ ބަދަލުކުރޭ', stallHelp: 'ފިހާރައިގައި ވިއްކާނެ އެއްޗެހި ހޮވާ', avatarHelp: 'ކެރެކްޓަރ ހޮވާ',
    start: 'އަހަރެންގެ ފިހާރަ ހުޅުވާ', chooseTrack: 'ދަތުރު ހޮވާ', chooseTheme: 'ރަށުގެ އުޑު ހޮވާ', chooseStall: 'ފިހާރަ ހޮވާ', chooseAvatar: 'ފިހާރަވެރިޔާ ހޮވާ',
    trackSub: 'ތިބާއަށް ރަނގަޅު ހިސާބު ދަތުރު ހޮވާ.', themeSub: 'ބާޒާރަށް އާ ކުލައެއް.', stallSub: 'ތިބާގެ ވާހަކަ ފަށާނީ ކޮންތާކުން؟', avatarSub: 'ފުރަތަމަ ކަސްޓަމަރަށް މަރުޙަބާ ކިޔާނީ ކާކު؟', close: 'ބަންދުކުރޭ',
    question: 'ސުވާލު / އޯޑަރު', shelves: 'ތަކެތި ހޮވާ', payment: 'ފައިސާ އަދި ނަތީޖާ', customer: 'ކަސްޓަމަރު', level: 'ފެންވަރު', mission: 'މިޝަން',
    orderPrompt: 'ކަސްޓަމަރުގެ ސުވާލު / އޯޑަރު:', curriculum: 'ކަރިކިއުލަމްގެ މަޤްޞަދު:', hint: 'އެހީ', hintOne: 'އޯޑަރު ކިޔާފައި ބޭނުންކުރާނެ ހިސާބު ނިންމާ.', hintTwo: 'އޯޑަރުގެ އަދަދުތައް އެއްޗަކަށްފަހު އަނެއްޗެއް ހިސާބުކުރޭ.', hintAnswer: 'ޖަވާބަކީ', hintCount: 'ބޭނުންވާ އެއްޗެއް ހޮވާފައި ކޮންމެ ފިތުމެއް ގުނާ.',
    toShelves: 'ތަކެތި ހޮވަން', shelvesTitle: 'ފިހާރައިން ތަކެތި ހޮވާ', step2: '3 ގެ ތެރެއިން 2 ވަނަ ފިޔަވަޅު', step3: '3 ގެ ތެރެއިން 3 ވަނަ ފިޔަވަޅު', step2of2: '2 ގެ ތެރެއިން 2 ވަނަ ފިޔަވަޅު',
    tray: 'ގުނާ ތަށި', selected: 'ހޮވިއްޖެ', packed: 'ތައްޔާރުކުރި ބާސްކެޓް', clear: 'ބާސްކެޓް ހުސްކުރޭ', emptyBasket: 'ބާސްކެޓަށް ލާން މަތީގައިވާ އެއްޗަކަށް ފިތާ.',
    backQuestion: 'ސުވާލަށް', toPayment: 'ފައިސާ ދައްކަން', checkout: 'ފައިސާ', checkoutFull: 'ފައިސާ އަދި ހިސާބު',
    selectedItems: 'ހޮވި ތަކެތި:', itemsInBasket: 'ބާސްކެޓުގައި', basketTotal: 'ބާސްކެޓުގެ ޖުމްލަ:', handBasket: 'ބާސްކެޓް ކަސްޓަމަރަށް ދީ',
    packedIntro: 'ތިބާ ބާސްކެޓަށް', packedOutro: 'ލީ، މީނާއަށް:', enterAnswer: 'ޖަވާބު ލިޔޭ (ރުފިޔާ ނުވަތަ އަދަދު):', backShelves: 'ތަކެތީގެ ތަނަށް', checkAnswer: 'ޖަވާބު ބަލާ އޯޑަރު ނިންމާ',
    picnicTitle: 'ޕިކްނިކް ބާސްކެޓް ޗެލެންޖް', picnicLead: 'ތަފާތު 3 އެއްޗެހި ހޮވާ، ޖުމްލަ 40–60 ރުފިޔާ.', picnicItems: 'ޕިކްނިކް ބާސްކެޓް:', total: 'ޖުމްލަ:', submitPicnic: 'ޕިކްނިކް ބާސްކެޓް ހުށަހަޅާ',
    decoratorTitle: 'ފިހާރަ ޒީނަތްތެރިކުރުން', decoratorLead: 'ހޯދި ފައިސާއިން ފިހާރަ ރީތިކުރޭ.', coins: 'ރުފިޔާ', equipped: 'ބޭނުންކުރަމުން', equip: 'ބޭނުންކުރޭ', buy: 'ގަނޭ',
    dashboardTitle: 'ދަސްކުރުމުގެ ކުރިއެރުން', dashboardLead: 'ކީ ސްޓޭޖް 1 އާއި 2 ގެ ހިސާބު', completed: 'ނިންމި އޯޑަރު', independent: 'އެހީ ނެތި ނިންމި', hintsUsed: 'ބޭނުންކުރި އެހީ', badges: 'ހޯދި ބެޖު', badgeTitle: 'ކަރިކިއުލަމް ބެޖު:', noBadges: 'ބެޖު ހޯދަން ކަސްޓަމަރުންނަށް ޚިދުމަތްދީ.',
    noCoins: 'ފައިސާ ނުފުދޭ. އިތުރު ކަސްޓަމަރުންނަށް ޚިދުމަތްދީ.', unlocked: 'ލިބިއްޖެ', validNumber: 'ކީޕެޑުން އަދަދެއް ލިޔޭ.', wrongAnswer: 'ޖަވާބު ރަނގަޅެއް ނޫން. އަލުން ހިސާބުކުރޭ.',
    perfect: 'ޝުކުރިއްޔާ! ފުރިހަމަ އޯޑަރެއް! 25 ރުފިޔާ ލިބިއްޖެ.', basketNeeds: 'ބާސްކެޓުގައި ހުންނަންވާނީ', adjustBasket: 'ރަނގަޅުކުރަން ތަކެތީގެ ތަނަށް ދޭ.',
    picnicSuccess: 'ވަރަށް ރަނގަޅު ޕިކްނިކް ބާސްކެޓެއް! 50 ރުފިޔާ ލިބިއްޖެ.', picnicError: 'ތަފާތު 3 އެއްޗެހި ހޮވާ، ޖުމްލަ 40–60 ރުފިޔާ.',
    nextCustomer: 'ދެން ކަސްޓަމަރު', remove: 'ނަގާ', myStall: 'އަހަރެންގެ ފިހާރަ', resume: 'އޯޑަރު ކުރިއަށް ގެންދޭ',
    levelPath: 'ފެންވަރުގެ މަގު', retryLevel: 'މި ފެންވަރު ތަމްރީނުކުރޭ', resetProgress: 'އާ ގޭމެއް ފަށާ', resetConfirm: 'ރައްކާކުރި ކުރިއެރުން ފޮހެ އާ ގޭމެއް ފަށަންތަ؟', soundOn: 'އަޑު ހުޅުވާ', soundOff: 'އަޑު ނިއްވާ',
    drawerTitle: 'ފައިސާ ފޮށި', drawerPaid: 'ކަސްޓަމަރު ދިން', drawerPrice: 'އަގު', drawerChange: 'ތަށީގައިވާ ބާކީ', giveChange: 'މި ބާކީ ދީ', clearTray: 'ތަށި ހުސްކުރޭ',
    tooMuch: '{n} ރުފިޔާ ގިނަވެއްޖެ. ފައިސާއެއް އަނބުރާ ނަގާ.', tooLittle: '{n} ރުފިޔާ މަދުވެއްޖެ. ކުޑަކޮށް އިތުރުކުރޭ.', tapMoney: 'ބާކީ ގުނަން ނޯޓާއި ފައިސާއަށް ފިތާ.',
    scaleTitle: 'ބާޒާރުގެ މިނުން', addKg: '1 ކިލޯ އިތުރުކުރޭ', removeKg: '1 ކިލޯ ނަގާ', reading: 'މިނުމުން ދައްކަނީ', perKg: 'ކިލޯއަކަށް',
    slicesTitle: 'މޭވާ ފަތި', slicesLead: 'ރެސިޕީއަށް ބޭނުންވާ ފަތިތަކަށް ފިތާ.', slicesChosen: 'ފަތި ހޮވިއްޖެ', shareUnits: '{n} އެއްޗެހި ފަތިތަކަށް ބަހާލާ', eachSlice: 'ކޮންމެ ފަތިއެއްގައި',
    traysTitle: 'ބަހާލާ ތަށިތައް', fillLead: 'އެއްޗެއް އިތުރުކުރަން ތަށިއަކަށް ފިތާ، ނުވަތަ ހުރިހާ ތަށިއެއް އެއްފަހަރާ ފުރާ.', addEach: 'ކޮންމެ ތަށިއަކަށް އެއްޗެއް', shareLead: 'ގޮނޑި ބަހާލާ، އެއް ބުރަކަށްފަހު އަނެއް ބުރެއް.', dealRound: 'އެއް ބުރު ބަހާލާ', pileLeft: 'ގޮނޑީގައި ބާކީ', inEach: 'ކޮންމެ ތަށިއެއްގައި', totalCount: 'ޖުމްލަ',
    handsOn: 'އަތުން', keypadTab: 'ކީޕެޑް', useAnswer: 'މި ޖަވާބު ބޭނުންކުރޭ', startAgain: 'އަލުން ފަށާ', helper: 'އަތުން ތަޖުރިބާކޮށްލާ', bronze: 'ލޯ', silver: 'ރިހި', gold: 'ރަން'
  }
};

const shopNames = {
  fruit: ['Island Produce Stall', 'Puesto de frutas de la isla'], bakery: ['Island Bakery & Hedhikaa', 'Panadería y hedhikaa'],
  garden: ['Island Agriculture & Seeds', 'Cultivos y semillas'], toy: ['Island Crafts & Toys', 'Artesanías y juguetes'],
  ocean: ['Ocean & Fishery Supply', 'Pesca y suministros marinos'], fish: ['Masveringe Fish Market', 'Mercado de pescado Masveringe']
};
const shopDescriptionsEs = {
  fruit: 'Frutas, cocos y productos frescos de Maldivas',
  bakery: 'Roshi y meriendas tradicionales recién hechas',
  garden: 'Plantas de invernadero, chiles y semillas',
  toy: 'Dhonis artesanales, juegos y rompecabezas',
  ocean: 'Equipo de pesca y artículos del océano',
  fish: 'Cortes de atún, pescado de arrecife y valhoamas del día'
};
const productNames = {
  kurumba: 'Coco kurumba', papaya: 'Papaya falho', mango: 'Mango anbu', lime: 'Lima limbo', watermelon: 'Sandía karakah', curryleaves: 'Hojas de curry',
  gulha: 'Gulha de pescado', masrooshi: 'Masrooshi', bajiya: 'Bajiya de pescado', roshi: 'Roshi fresco', bondibaiy: 'Saagu bondibaiy', cupcake: 'Pastelito de coco',
  mirus: 'Planta de chile mirus', papayaseed: 'Semillas de papaya', can: 'Regadera', pot: 'Maceta de barro', fertilizer: 'Abono isleño', sapling: 'Palmera joven',
  dhoni: 'Dhoni de madera', blocks: 'Bloques de cáscara de coco', puzzle: 'Rompecabezas de arrecife', top: 'Peonza', bear: 'Tortuga de peluche', shellcraft: 'Artesanía de caracolas',
  roanu: 'Cuerda de fibra roanu', tuna: 'Atún listado', yellowfin: 'Trozo de atún aleta amarilla', reel: 'Carrete de pesca', compass: 'Brújula de latón', hat: 'Sombrero de pescador',
  tunaloin: 'Lomo de atún', reeffish: 'Pescado de arrecife', valhoamas: 'Valhoamas (atún ahumado)', lobster: 'Langosta espinosa', icebox: 'Nevera de hielo', rod: 'Caña de pescar'
};
const themes = { sunny: 'Playa soleada', sunset: 'Atardecer del atolón', lagoon: 'Laguna azul', night: 'Mercado nocturno', jungle: 'Palmeras verdes' };
const upgradeNames = { awning_red: 'Toldo tradicional a rayas', awning_mint: 'Toldo tropical verde', sign_gold: 'Letrero brillante', mascot_parrot: 'Mascota loro', plant_flower: 'Macetas de hibisco', lamp_festive: 'Faroles de festival' };
const customerStoriesEs = [
  'Busca frutas y meriendas para la familia.',
  'Prepara semillas y tierra para plantar en la isla.',
  'Reúne provisiones para navegar por el atolón.',
  'Busca ingredientes para preparar hedhikaa.',
  'Reúne materiales para la clase de matemáticas.',
  'Calcula alimentos para una investigación de salud.'
];
const customerNamesEs = ['Aminath de Malé', 'Moosa el agricultor', 'Capitán Ibrahim', 'Mariyam la panadera', 'Hawwa la maestra', 'Dr. Hassan'];
const skillNamesEs = {
  'KS1 Strand 1: Count & Match Quantities': 'Etapa 1: contar y relacionar cantidades',
  'KS1 Strand 1: Compare & Count On': 'Etapa 1: comparar y seguir contando',
  'KS1 Strand 1: Addition within 20': 'Etapa 1: sumas hasta 20',
  'KS1 Strand 2: MVR Currency & Subtraction': 'Etapa 1: dinero y restas',
  'KS1 Strand 2: Whole Number MVR Budgeting': 'Etapa 1: presupuestos sencillos',
  'KS1 Strand 1 & 2: Combined Operations': 'Etapa 1: operaciones combinadas',
  'KS2 Strand 1: Adding Whole MVR Prices': 'Etapa 2: sumar precios',
  'KS2 Strand 1: Multiplication & Equal Groups': 'Etapa 2: multiplicar grupos iguales',
  'KS2 Strand 1: Division & Fair Sharing': 'Etapa 2: dividir y repartir',
  'KS2 Strand 2: MVR Exact Change': 'Etapa 2: calcular el cambio',
  'KS2 Strand 1: Fractions & Parts': 'Etapa 2: fracciones y partes',
  'KS2 Strand 1 & 2: Multistep Order Solving': 'Etapa 2: problemas de varios pasos',
  'KS2 Upper Strand 1: Decimal Addition': 'Etapa 2 avanzada: sumar decimales',
  'KS2 Upper Strand 2: Weight & Rates': 'Etapa 2 avanzada: peso y tarifas',
  'KS2 Upper Strand 1: Proportional Ratios': 'Etapa 2 avanzada: proporciones',
  'KS2 Upper Strand 1: Percentage Discounts': 'Etapa 2 avanzada: descuentos porcentuales',
  'KS2 Upper Strand 2: Capital & Budget Management': 'Etapa 2 avanzada: capital y presupuesto',
  'KS2 Upper Strand 1 & 2: Revenue, Costs & Net Profit': 'Etapa 2 avanzada: ingresos, costos y ganancias'
};

/* NEEDS NATIVE DHIVEHI REVIEW: names below are drafts. */
const shopNamesDv = {
  fruit: 'ރަށުގެ މޭވާ ފިހާރަ', bakery: 'ރަށުގެ ބޭކަރީ އަދި ހެދިކާ', garden: 'ރަށުގެ ދަނޑުވެރިކަން އަދި އޮށް',
  toy: 'ރަށުގެ ހުނަރު އަދި ކުޅިވަރު', ocean: 'ކަނޑު އަދި މަސްވެރިކަމުގެ ސާމާނު', fish: 'މަސްވެރިންގެ މާކެޓު'
};
const shopDescriptionsDv = {
  fruit: 'ތާޒާ ދިވެހި މޭވާ، ކުރުނބާ އަދި ރަށު އުފެއްދުން', bakery: 'ހޫނު ރޮށި އަދި ދިވެހި ހެދިކާ', garden: 'ގަސް، މިރުސް ގަސް އަދި އޮށް',
  toy: 'އަތުން ހެދި ދޯނި، ކުޅިވަރު އަދި ޕަޒަލް', ocean: 'މަސްވެރިކަމުގެ ސާމާނު އަދި ކަނޑުގެ ތަކެތި', fish: 'ކަޅުބިލަމަސް، ފަރުމަސް އަދި ވަޅޯމަސް'
};
const productNamesDv = {
  kurumba: 'ކުރުނބާ', papaya: 'ފަޅޯ', mango: 'އަނބު', lime: 'ލުނބޯ', watermelon: 'ކަރާ', curryleaves: 'ހިކަނދިފަތް',
  gulha: 'މަސް ގުލަ', masrooshi: 'މަސްރޮށި', bajiya: 'މަސް ބަޖިޔާ', roshi: 'ރޮށި', bondibaiy: 'ސާގު ބޮނޑިބަތް', cupcake: 'ކާށި ކަޕްކޭކް',
  mirus: 'ގިތެޔޮ މިރުސް ގަސް', papayaseed: 'ފަޅޯ އޮށް', can: 'ފެންދޭ ދަޅު', pot: 'މެށި ތަށި', fertilizer: 'ރަށު ހަކުރު', sapling: 'ރުއް ފެޅި',
  dhoni: 'ލަކުޑި ދޯނި', blocks: 'ކާށި ކޮތަޅު ބްލޮކް', puzzle: 'ފަރުގެ ޕަޒަލް', top: 'ކަތުރު', bear: 'ވެލާ ކުޅިވަރު', shellcraft: 'ބޮލި ހުނަރު',
  roanu: 'ރޯނު', tuna: 'ކަޅުބިލަމަސް', yellowfin: 'ކަންނެލި ފަތި', reel: 'ބުޅިދަނޑީގެ ރީލް', compass: 'ލޯ ކޮމްޕާސް', hat: 'މަސްވެރިންގެ ތޮޕި',
  tunaloin: 'ކަޅުބިލަމަހުގެ ކޮޅު', reeffish: 'ފަރުމަސް', valhoamas: 'ވަޅޯމަސް', lobster: 'ޅަގަނޑު', icebox: 'އައިސް ފޮށި', rod: 'ބުޅިދަނޑި'
};
const themesDv = { sunny: 'އިރު އަލި ގޮނޑުދޮށް', sunset: 'އިރުއޮއްސޭ ވަގުތު', lagoon: 'ފެހި ފަޅު', night: 'ރޭގަނޑު ބާޒާރު', jungle: 'ރުއްގަސް' };
const upgradeNamesDv = { awning_red: 'ރަތް ފަށް ދިގު ފޭރާން', awning_mint: 'ފެހި ފޭރާން', sign_gold: 'ރަން ބޯޑު', mascot_parrot: 'ފިހާރައިގެ ބަތްތެއް', plant_flower: 'ހިބިސްކަސް މާ ފޮށި', lamp_festive: 'ފެސްޓިވަލް ބައްތި' };
const customerStoriesDv = [
  'ޢާއިލާއަށް މޭވާ އަދި ހެދިކާ ހޯދަނީ.',
  'ރަށުގައި ގަސް އިންދަން އޮށާއި ވެލި ތައްޔާރުކުރަނީ.',
  'އަތޮޅުތެރޭ ދަތުރަށް ތަކެތި ރައްކާކުރަނީ.',
  'ހަވީރު ހެދިކާއަށް ބޭނުންވާ ތަކެތި ހޯދަނީ.',
  'ހިސާބު ކްލާހަށް ބޭނުންވާ ތަކެތި އެއްކުރަނީ.',
  'ރަށުގެ ސިއްހަތު ދިރާސާއަށް ކާނާ ހިސާބުކުރަނީ.'
];
const customerNamesDv = ['މާލޭގެ އާމިނަތު', 'ދަނޑުވެރި މޫސާ', 'ކެޕްޓަން އިބްރާހީމް', 'ބޭކަރު މަރިޔަމް', 'މުދައްރިސާ ހައްވާ', 'ޑޮކްޓަރ ހަސަން'];
const skillNamesDv = {
  'KS1 Strand 1: Count & Match Quantities': 'ކީ ސްޓޭޖް 1: ގުނުން އަދި އަދަދު ގުޅުވުން',
  'KS1 Strand 1: Compare & Count On': 'ކީ ސްޓޭޖް 1: އަޅާކިޔުން އަދި ކުރިއަށް ގުނުން',
  'KS1 Strand 1: Addition within 20': 'ކީ ސްޓޭޖް 1: 20 އާއި ހަމައަށް އެއްކުރުން',
  'KS1 Strand 2: MVR Currency & Subtraction': 'ކީ ސްޓޭޖް 1: ރުފިޔާ އަދި އުނިކުރުން',
  'KS1 Strand 2: Whole Number MVR Budgeting': 'ކީ ސްޓޭޖް 1: ރުފިޔާގެ ބަޖެޓް',
  'KS1 Strand 1 & 2: Combined Operations': 'ކީ ސްޓޭޖް 1: ގުޅިފައިވާ ހިސާބު',
  'KS2 Strand 1: Adding Whole MVR Prices': 'ކީ ސްޓޭޖް 2: އަގުތައް އެއްކުރުން',
  'KS2 Strand 1: Multiplication & Equal Groups': 'ކީ ސްޓޭޖް 2: ގުނުން އަދި އެއްވަރު ގްރޫޕް',
  'KS2 Strand 1: Division & Fair Sharing': 'ކީ ސްޓޭޖް 2: ބެހުން އަދި އިންސާފުން ބެހުން',
  'KS2 Strand 2: MVR Exact Change': 'ކީ ސްޓޭޖް 2: ރަނގަޅު ބާކީ',
  'KS2 Strand 1: Fractions & Parts': 'ކީ ސްޓޭޖް 2: ބައިތައް',
  'KS2 Strand 1 & 2: Multistep Order Solving': 'ކީ ސްޓޭޖް 2: ގިނަ ފިޔަވަޅުގެ އޯޑަރު',
  'KS2 Upper Strand 1: Decimal Addition': 'ކީ ސްޓޭޖް 2 މަތި: ޑެސިމަލް އެއްކުރުން',
  'KS2 Upper Strand 2: Weight & Rates': 'ކީ ސްޓޭޖް 2 މަތި: ބަރުދަން އަދި ރޭޓް',
  'KS2 Upper Strand 1: Proportional Ratios': 'ކީ ސްޓޭޖް 2 މަތި: ނިސްބަތް',
  'KS2 Upper Strand 1: Percentage Discounts': 'ކީ ސްޓޭޖް 2 މަތި: އިންސައްތަ ޑިސްކައުންޓް',
  'KS2 Upper Strand 2: Capital & Budget Management': 'ކީ ސްޓޭޖް 2 މަތި: ކެޕިޓަލް އަދި ބަޖެޓް',
  'KS2 Upper Strand 1 & 2: Revenue, Costs & Net Profit': 'ކީ ސްޓޭޖް 2 މަތި: އާމްދަނީ، ޚަރަދު އަދި ފައިދާ'
};

export const LANGUAGES = [
  { id: 'en', label: 'English', dir: 'ltr' },
  { id: 'dv', label: 'ދިވެހި', dir: 'rtl' },
  { id: 'es', label: 'Español', dir: 'ltr' },
];
export const langDir = (language) => (language === 'dv' ? 'rtl' : 'ltr');
export const fill = (text, values) => text.replace(/\{(\w+)\}/g, (_, k) => (values[k] ?? ''));
const pick = (language, en, es, dv) => (language === 'es' ? (es ?? en) : language === 'dv' ? (dv ?? en) : en);

export const t = (language, key) => words[language]?.[key] || words.en[key] || key;
export const localShop = (language, shop) => pick(language, shop.name, shopNames[shop.id]?.[1], shopNamesDv[shop.id]);
export const localShopDescription = (language, shop) => pick(language, shop.subtitle, shopDescriptionsEs[shop.id], shopDescriptionsDv[shop.id]);
export const localProduct = (language, product) => pick(language, product.name, productNames[product.id], productNamesDv[product.id]);
export const localTheme = (language, theme) => pick(language, theme.name, themes[theme.id], themesDv[theme.id]);
export const localUpgrade = (language, upgrade) => pick(language, upgrade.name, upgradeNames[upgrade.id], upgradeNamesDv[upgrade.id]);
export const localCustomerStory = (language, customerIndex, customer) => pick(language, customer.story, customerStoriesEs[customerIndex % customerStoriesEs.length], customerStoriesDv[customerIndex % customerStoriesDv.length]);
export const localCustomerName = (language, customerIndex, customer) => pick(language, customer.name, customerNamesEs[customerIndex % customerNamesEs.length], customerNamesDv[customerIndex % customerNamesDv.length]);
export const localSkill = (language, skillName) => pick(language, skillName, skillNamesEs[skillName], skillNamesDv[skillName]);
export const localMission = (language, mission) => {
  let text = pick(language, mission.instruction, mission.instructionEs, mission.instructionDv) || mission.instruction;
  if (language !== 'en') {
    const names = language === 'es' ? productNames : productNamesDv;
    for (const [id, translated] of Object.entries(names)) {
      const original = Object.values(importedProducts).find(product => product.id === id)?.name;
      if (original) text = text.replaceAll(original, translated);
    }
  }
  return text;
};

const importedProducts = Object.values(SHOPS).flatMap(shop => shop.products);

// Everything with a Dhivehi draft, beside its English source, for
// tools/dhivehi-review.mjs to lay out in docs/dhivehi-review.md.
export const dhivehiReview = () => ({
  ui: Object.keys(words.en).map((k) => ({ key: k, en: words.en[k], dv: words.dv[k] })),
  shops: Object.values(SHOPS).map((s) => ({ key: s.id, en: s.name, dv: shopNamesDv[s.id], enDetail: s.subtitle, dvDetail: shopDescriptionsDv[s.id] })),
  products: Object.values(SHOPS).flatMap((s) => s.products).map((p) => ({ key: p.id, en: p.name, dv: productNamesDv[p.id] })),
  themes: Object.entries(themesDv).map(([k, dv]) => ({ key: k, dv })),
  upgrades: Object.entries(upgradeNamesDv).map(([k, dv]) => ({ key: k, dv })),
  customers: customerNamesDv.map((dv, i) => ({ key: i, dv, story: customerStoriesDv[i] })),
  skills: Object.entries(skillNamesDv).map(([en, dv]) => ({ key: en, en, dv })),
});
