import React, { useState, useEffect, useMemo, useRef } from 'react';
import confetti from 'canvas-confetti';
import { UI_THEMES, SHOPS, AVATARS, CUSTOMERS, SHOP_UPGRADES } from './data';
import { playSound, setMuted } from './audio';
import { generateUniqueMission } from './missions';
import HomeSetup from './HomeSetup';
import { t, localShop, localTheme, localProduct, localUpgrade, localMission, localCustomerStory, localCustomerName, localSkill, LANGUAGES, langDir } from './i18n';
import { ART, backdropUrl, basketUrl, badgeTier } from './art';
import Art from './components/Art';
import StallView from './components/Stall';
import { CoinBurst, DhoniSail } from './components/Effects';
import { CashDrawer, MarketScale, SliceBoard, ShareTrays } from './components/Manipulatives';
import { basketState } from './manipulatives';
function MainApp() {
        const saved = useMemo(() => {
          try { return JSON.parse(localStorage.getItem('math-market-progress-v1')) || {}; }
          catch { return {}; }
        }, []);
        // App modes: 'home', 'story', 'challenge', 'decorator', 'dashboard'
        const [mode, setMode] = useState('home');
        const [language, setLanguage] = useState(['en', 'es', 'dv'].includes(saved.language) ? saved.language : 'en');
        const [soundOff, setSoundOff] = useState(Boolean(saved.soundOff));
        const tr = key => t(language, key);
        const [uiTheme, setUiTheme] = useState(UI_THEMES[saved.uiTheme] ? saved.uiTheme : 'sunny');
        const [track, setTrack] = useState(['explorer', 'manager', 'planner'].includes(saved.track) ? saved.track : 'explorer');
        const [currentShopId, setCurrentShopId] = useState(SHOPS[saved.currentShopId] ? saved.currentShopId : 'fruit');
        const [avatarId, setAvatarId] = useState(saved.avatarId || 'aminath');
        const [coins, setCoins] = useState(Number.isFinite(saved.coins) ? saved.coins : 250);
        const [level, setLevel] = useState(Number.isInteger(saved.level) && saved.level >= 1 && saved.level <= 6 ? saved.level : 1);
        const [customerIndex, setCustomerIndex] = useState(Number.isInteger(saved.customerIndex) && saved.customerIndex >= 0 ? saved.customerIndex : 0);

        // 3-STEP WORKFLOW STATE FOR STORY MODE ('order', 'shelves', 'payment')
        const [storyStep, setStoryStep] = useState(['order', 'shelves', 'payment'].includes(saved.storyStep) ? saved.storyStep : 'order');

        const currentUiTheme = UI_THEMES[uiTheme];
        const selectedAvatarObj = AVATARS.find(a => a.id === avatarId) || AVATARS[0];

        useEffect(() => {
          document.body.className = `${currentUiTheme.bodyBg} min-h-screen flex flex-col justify-between selection:bg-amber-200 transition-colors duration-500 overflow-hidden`;
        }, [uiTheme]);
        useEffect(() => { document.documentElement.lang = language; document.documentElement.dir = langDir(language); }, [language]);
        useEffect(() => { setMuted(soundOff); }, [soundOff]);

        const [basket, setBasket] = useState(() => Array.isArray(saved.basketIds) ? saved.basketIds.map(id => Object.values(SHOPS).flatMap(shop => shop.products).find(p => p.id === id)).filter(Boolean) : []);
        const [userAnswer, setUserAnswer] = useState(typeof saved.userAnswer === 'string' ? saved.userAnswer : '');
        const [hintLevel, setHintLevel] = useState(Number.isInteger(saved.hintLevel) ? saved.hintLevel : 0);
        const [message, setMessage] = useState(null);
        // The customer's face: neutral while they wait, happy on a right answer, thinking on a wrong one.
        const [mood, setMood] = useState('neutral');
        const [burst, setBurst] = useState(0);
        const [sail, setSail] = useState(0);
        // On narrow screens the hands-on helper and the keypad take turns.
        const [payView, setPayView] = useState('hands');
        const [inventory, setInventory] = useState(Array.isArray(saved.inventory) ? saved.inventory : ['plant_flower']);
        const [equipped, setEquipped] = useState(saved.equipped || { awning: null, sign: null, mascot: null, plant: 'plant_flower' });

        const [earnedBadges, setEarnedBadges] = useState(Array.isArray(saved.earnedBadges) ? saved.earnedBadges : []);
        const [stats, setStats] = useState({
          completedOrders: saved.stats?.completedOrders ?? saved.customerIndex ?? 0,
          independentSuccess: saved.stats?.independentSuccess || 0,
          hintsRequested: saved.stats?.hintsRequested || 0,
          skillsPracticed: new Set(saved.stats?.skillsPracticed || []),
          badgeCounts: saved.stats?.badgeCounts && typeof saved.stats.badgeCounts === 'object' ? saved.stats.badgeCounts : {}
        });

        const [challengeBasket, setChallengeBasket] = useState(() => Array.isArray(saved.challengeBasketIds) ? saved.challengeBasketIds.map(id => Object.values(SHOPS).flatMap(shop => shop.products).find(p => p.id === id)).filter(Boolean) : []);
        const [challengeRound, setChallengeRound] = useState(Number.isInteger(saved.challengeRound) ? saved.challengeRound : 0);
        const [completing, setCompleting] = useState(Boolean(saved.completing));

        useEffect(() => {
          try {
            localStorage.setItem('math-market-progress-v1', JSON.stringify({
              uiTheme, track, currentShopId, avatarId, coins, level, customerIndex, language, soundOff,
              inventory, equipped, earnedBadges, storyStep, basketIds: basket.map(item => item.id || item),
              userAnswer, hintLevel, challengeBasketIds: challengeBasket.map(item => item.id || item), challengeRound, completing,
              stats: { ...stats, skillsPracticed: [...stats.skillsPracticed] }
            }));
          } catch (e) { /* Browser storage may be unavailable. */ }
        }, [uiTheme, track, currentShopId, avatarId, coins, level, customerIndex, language, soundOff, inventory, equipped, earnedBadges, storyStep, basket, userAnswer, hintLevel, challengeBasket, challengeRound, completing, stats]);

        const activeShop = SHOPS[currentShopId];
        const challengeQuantity = [3, 2, 4][challengeRound % 3];
        const challengeMinimum = [...activeShop.products].sort((a, b) => a.price - b.price).slice(0, challengeQuantity).reduce((sum, item) => sum + item.price, 0);
        const challengeMaximum = challengeMinimum + 20;
        const challengeGoal = language === 'es'
          ? `Elige ${challengeQuantity} artículos distintos por un total de ${challengeMinimum}–${challengeMaximum} MVR.`
          : language === 'dv'
          ? `ތަފާތު ${challengeQuantity} އެއްޗެހި ހޮވާ، ޖުމްލަ ${challengeMinimum}–${challengeMaximum} ރުފިޔާ.` /* NEEDS NATIVE DHIVEHI REVIEW */
          : `Choose ${challengeQuantity} different items totaling MVR ${challengeMinimum}–${challengeMaximum}.`;
        const currentCustomer = CUSTOMERS[customerIndex % CUSTOMERS.length];
        // Customers are the same six islanders as the shopkeepers, in the same order.
        const customerCharacter = AVATARS[customerIndex % AVATARS.length];

        const usedQuestionKeysRef = useRef(new Set());

        const currentMission = useMemo(() => {
          return generateUniqueMission(track, level, activeShop, customerIndex, usedQuestionKeysRef.current);
        }, [track, level, currentShopId, customerIndex, activeShop]);
        const needsShelves = currentMission.type === 'count_items';
        const activeStep = !needsShelves && storyStep === 'shelves' ? 'order' : storyStep;
        const missionHints = language !== 'en'
          ? currentMission.type === 'count_items'
            ? [tr('hintCount'), `${tr('basketNeeds')} ${currentMission.targetQty} ${localProduct(language, currentMission.item)}.`, tr('adjustBasket')]
            : [tr('hintOne'), tr('hintTwo'), `${tr('hintAnswer')} ${currentMission.expectedNumeric}.`]
          : currentMission.hints;

        const triggerConfetti = () => {
          try {
            if (confetti) {
              confetti({ particleCount: 70, spread: 60, origin: { y: 0.6 } });
            }
          } catch (e) {}
        };

        const handleKeypadPress = (val) => {
          playSound('click');
          if (val === 'DEL') {
            setUserAnswer(prev => prev.slice(0, -1));
          } else if (val === 'CLEAR') {
            setUserAnswer('');
          } else {
            if (val === '.' && userAnswer.includes('.')) return;
            if (userAnswer.length > 8) return;
            setUserAnswer(prev => prev + val);
          }
        };

        const handleAddToBasket = (item) => {
          playSound('item');
          setBasket(prev => [...prev, item]);
        };

        const handleRemoveFromBasket = (index) => {
          playSound('click');
          setBasket(prev => prev.filter((_, i) => i !== index));
        };

        const handleVerifyAnswer = () => {
          if (completing) return;
          if (currentMission.type === 'count_items') {
            const count = basket.length;
            if (count === currentMission.targetQty && basket.every(item => item.id === currentMission.item.id)) {
              handleSuccess();
            } else {
              playSound('hint');
              setMood('thinking');
              setMessage({
                type: 'error',
                text: `${tr('basketNeeds')} ${currentMission.targetQty} ${localProduct(language, currentMission.item)}. ${tr('adjustBasket')}`
              });
            }
          } else {
          const parsed = Number(userAnswer);
            if (userAnswer.trim() === '' || !Number.isFinite(parsed)) {
              setMessage({ type: 'error', text: tr('validNumber') });
              return;
            }
            const expected = currentMission.expectedNumeric;
            if (Math.round(parsed * 100) === Math.round(expected * 100)) {
              handleSuccess();
            } else {
              playSound('hint');
              setMood('thinking');
              setMessage({
                type: 'error',
                text: `${tr('wrongAnswer')} ${missionHints[Math.min(hintLevel, Math.max(0, missionHints.length - 2))]}`
              });
            }
          }
        };

        const handleSuccess = () => {
          setCompleting(true);
          setMood('happy');
          setBurst(n => n + 1);
          playSound('success');
          if (!window.matchMedia('(prefers-reduced-motion: reduce)').matches) triggerConfetti();
          const earned = 25;
          setCoins(prev => prev + earned);

          if (!earnedBadges.includes(currentMission.badgeName)) {
            setEarnedBadges(prev => [...prev, currentMission.badgeName]);
          }

          setStats(prev => ({
            ...prev,
            completedOrders: prev.completedOrders + 1,
            independentSuccess: hintLevel === 0 ? prev.independentSuccess + 1 : prev.independentSuccess,
            skillsPracticed: new Set([...prev.skillsPracticed, currentMission.strategyName]),
            badgeCounts: { ...prev.badgeCounts, [currentMission.badgeId]: (prev.badgeCounts[currentMission.badgeId] || 0) + 1 }
          }));

          setMessage({
            type: 'success',
            text: tr('perfect')
          });

        };

        const handleNextCustomer = () => {
          setCompleting(false);
          setBasket([]);
          setUserAnswer('');
          setHintLevel(0);
          setMessage(null);
          setStoryStep('order');
          setMood('neutral');
          setPayView('hands');
          setSail(n => n + 1);
          setCustomerIndex(prev => prev + 1);
          if ((customerIndex + 1) % 3 === 0 && level < 6) setLevel(prev => prev + 1);
        };

        const handleBuyUpgrade = (upgrade) => {
          if (coins < upgrade.price) {
            setMessage({ type: 'error', text: tr('noCoins') });
            return;
          }
          playSound('coin');
          setCoins(prev => prev - upgrade.price);
          setInventory(prev => [...prev, upgrade.id]);
          setEquipped(prev => ({ ...prev, [upgrade.type]: upgrade.id }));
          setMessage({ type: 'success', text: `${tr('unlocked')}: ${localUpgrade(language, upgrade)}!` });
        };

        const handleEquipItem = (upgrade) => {
          playSound('click');
          setEquipped(prev => ({ ...prev, [upgrade.type]: upgrade.id }));
        };

        // The badge's own name, for a track-level id, from the mission generator.
        const earnedBadgeName = (id) => {
          const [tk, lv] = id.split('-');
          try { return generateUniqueMission(tk, Number(lv), activeShop, 0, null).badgeName; } catch { return null; }
        };

        const handleResetProgress = () => {
          if (!window.confirm(tr('resetConfirm'))) return;
          localStorage.removeItem('math-market-progress-v1');
          window.location.reload();
        };

        const resetCurrentOrder = () => {
          setBasket([]);
          setUserAnswer('');
          setHintLevel(0);
          setMessage(null);
          setCompleting(false);
          setStoryStep('order');
          setMood('neutral');
        };

        // A manipulative found the answer: put it in the answer box and check it.
        const applyManipulativeAnswer = (value) => {
          setUserAnswer(String(Number.isInteger(value) ? value : Number(value.toFixed(2))));
          setPayView('keypad');
          playSound('click');
        };
        const manipulative = currentMission.params?.manipulative;
        const manipItem = currentMission.params?.itemId ? activeShop.products.find(p => p.id === currentMission.params.itemId) || currentMission.item : (currentMission.item || activeShop.products[0]);

        const submitPicnic = () => {
          const total = challengeBasket.reduce((sum, item) => sum + item.price, 0);
          const uniqueTypes = new Set(challengeBasket.map(i => i.id)).size;
          if (challengeBasket.length === challengeQuantity && uniqueTypes === challengeQuantity && total >= challengeMinimum && total <= challengeMaximum) {
            playSound('success');
            if (!window.matchMedia('(prefers-reduced-motion: reduce)').matches) triggerConfetti();
            setCoins(c => c + 50);
            setMessage({ type: 'success', text: tr('picnicSuccess') });
            setChallengeBasket([]);
            setChallengeRound(round => round + 1);
          } else {
            playSound('hint');
            setMessage({ type: 'error', text: `${challengeGoal} ${tr('total')} MVR ${total.toFixed(2)}.` });
          }
        };
        const trackButtons = [
          { id: 'explorer', icon: '🌱', label: language === 'es' ? 'Explorador' : language === 'dv' ? 'ހޯދުންތެރިޔާ' : 'Explorer', ks: 'KS1' },
          { id: 'manager', icon: '📦', label: language === 'es' ? 'Gerente' : language === 'dv' ? 'މެނޭޖަރު' : 'Manager', ks: 'KS2' },
          { id: 'planner', icon: '📊', label: language === 'es' ? 'Planificador' : language === 'dv' ? 'ރޭވުންތެރިޔާ' : 'Planner', ks: 'KS2+' },
        ];
        const tabs = [
          { id: 'story', icon: 'fa-store', label: tr('serve') },
          { id: 'challenge', icon: 'fa-basket-shopping', label: tr('picnic') },
          { id: 'decorator', icon: 'fa-paint-roller', label: tr('decorate') },
          { id: 'dashboard', icon: 'fa-chart-line', label: tr('progress') },
        ];
        const latestHint = hintLevel > 0 ? missionHints[Math.min(hintLevel, missionHints.length) - 1] : null;
        const keypad = (
          <div className={`${currentUiTheme.keypadBg} game-keypad keypad border`}>
            <div className="keypad-label">{tr('enterAnswer')}</div>
            <div className="keypad-display" aria-live="polite">{userAnswer || '0'}</div>
            <div className="keypad-grid">
              {['7','8','9','DEL','4','5','6','CLEAR','1','2','3','.','0'].map(k => (
                <button key={k} type="button" onClick={() => handleKeypadPress(k)}
                  className={`${currentUiTheme.keypadKey} keypad-key border ${k === 'DEL' || k === 'CLEAR' ? 'is-edit' : ''} ${k === '0' ? 'is-wide' : ''}`}>{k}</button>
              ))}
            </div>
          </div>
        );
        const MAX_TRAY = Math.max(10, currentMission.targetQty || 0);

        return (
          <div className="app game-shell">
            {ART.backdrops.includes(uiTheme) && <div className={`game-backdrop ${currentUiTheme.isDark ? 'is-dark' : ''}`} aria-hidden="true"
              style={{ '--backdrop-wide': `url("${backdropUrl(uiTheme, 'wide')}")`, '--backdrop-tall': `url("${backdropUrl(uiTheme, 'tall')}")` }} />}

            {/* HEADER: one row of controls, and the tabs once the game is open */}
            <header className={`${currentUiTheme.headerBg} game-header app-header border-b`}>
              <div className="hdr-row">
                <div className="hdr-brand">
                  <span className="hdr-logo" aria-hidden="true">🌴</span>
                  <h1 className="font-display">Math Market <span className="hdr-tag">Maldives NCF</span></h1>
                </div>
                <button type="button" onClick={() => { setMode('home'); playSound('click'); }} className="hdr-btn hdr-home" aria-label={tr('home')}>
                  <span aria-hidden="true">🏠</span><span className="hdr-label">{tr('home')}</span>
                </button>
                <div className="hdr-tracks" role="group" aria-label={tr('chooseTrack')}>
                  {trackButtons.map(tb => (
                    <button key={tb.id} type="button" onClick={() => { resetCurrentOrder(); setTrack(tb.id); setLevel(1); playSound('click'); }}
                      className={`${track === tb.id ? currentUiTheme.navActive : currentUiTheme.navInactive} hdr-track`} aria-pressed={track === tb.id}>
                      <span aria-hidden="true">{tb.icon}</span> {tb.label} <span className="hdr-ks">({tb.ks})</span>
                    </button>
                  ))}
                </div>
                <div className="hdr-right">
                  <div className="hdr-coins"><span aria-hidden="true">🪙</span><span>{coins}</span><span className="hdr-label"> MVR</span></div>
                  <select value={uiTheme} onChange={(e) => { setUiTheme(e.target.value); playSound('click'); }} aria-label={tr('chooseTheme')} className="hdr-select hdr-theme">
                    {Object.values(UI_THEMES).map(th => <option key={th.id} value={th.id} className="text-slate-800">{th.icon} {localTheme(language, th)}</option>)}
                  </select>
                  <select value={language} onChange={e => setLanguage(e.target.value)} aria-label="Language / ބަސް / Idioma" className="hdr-select hdr-lang">
                    {LANGUAGES.map(l => <option key={l.id} value={l.id} lang={l.id} dir={l.dir}>{l.label}</option>)}
                  </select>
                  <button type="button" onClick={() => setSoundOff(value => !value)} aria-label={tr(soundOff ? 'soundOn' : 'soundOff')} aria-pressed={soundOff} className="hdr-btn hdr-sound">{soundOff ? '🔇' : '🔊'}</button>
                </div>
              </div>
              {mode !== 'home' && (
                <nav className="hdr-nav game-nav">
                  <div className="game-nav-tabs hdr-tabs">
                    {tabs.map(tb => (
                      <button key={tb.id} type="button" onClick={() => { setMode(tb.id); playSound('click'); }}
                        className={`${mode === tb.id ? currentUiTheme.navActive : currentUiTheme.navInactive} hdr-tab`} aria-current={mode === tb.id ? 'page' : undefined}>
                        <i className={`fa-solid ${tb.icon}`} aria-hidden="true"></i><span>{tb.label}</span>
                      </button>
                    ))}
                  </div>
                  <div className="game-stalls hdr-stalls">
                    {Object.values(SHOPS).map(s => (
                      <button key={s.id} type="button" onClick={() => { resetCurrentOrder(); setChallengeBasket([]); setCurrentShopId(s.id); playSound('click'); }}
                        title={localShop(language, s)} aria-label={localShop(language, s)} aria-pressed={currentShopId === s.id}
                        className={`hdr-stall ${currentShopId === s.id ? 'is-on' : ''}`}>
                        <i className={`fa-solid ${s.icon}`} aria-hidden="true"></i>
                      </button>
                    ))}
                  </div>
                </nav>
              )}
            </header>

            <main className="app-main game-main">
              {/* The message floats over the screen rather than pushing it down. */}
              {message && (
                <div role="status" aria-live="polite" className={`app-toast ${message.type === 'success' ? 'bg-emerald-500 border-emerald-400' : 'bg-rose-500 border-rose-400'}`}>
                  <span aria-hidden="true">{message.type === 'success' ? '🎉' : '💡'}</span>
                  <p>{message.text}</p>
                  <button type="button" onClick={() => setMessage(null)} aria-label={tr('close')}>✕</button>
                </div>
              )}
              <CoinBurst play={burst} />

              {mode === 'home' && <HomeSetup
                track={track} setTrack={(value) => { resetCurrentOrder(); setTrack(value); setLevel(1); }}
                uiTheme={uiTheme} setUiTheme={setUiTheme}
                currentShopId={currentShopId} setCurrentShopId={(value) => { resetCurrentOrder(); setChallengeBasket([]); setCurrentShopId(value); }}
                avatarId={avatarId} setAvatarId={setAvatarId}
                language={language}
                resume={storyStep !== 'order' || basket.length > 0 || Boolean(userAnswer) || completing}
                onStart={() => { playSound('success'); setMode('story'); }}
              />}

              {mode === 'story' && (
                <div className="story game-story">
                  <div className={`game-steps steps ${needsShelves ? 'is-three' : ''}`}>
                    <button type="button" onClick={() => { if (!completing) setStoryStep('order'); playSound('click'); }}
                      className={`step border ${activeStep === 'order' ? currentUiTheme.stepActive : 'step-off'}`}><span className="step-n">1</span><span>{tr('question')}</span></button>
                    {needsShelves && <button type="button" onClick={() => { setStoryStep('shelves'); playSound('click'); }}
                      className={`step border ${storyStep === 'shelves' ? currentUiTheme.stepActive : 'step-off'}`}><span className="step-n">2</span><span>{tr('shelves')}</span></button>}
                    <button type="button" onClick={() => { if (!completing) setStoryStep('payment'); playSound('click'); }}
                      className={`step border ${activeStep === 'payment' ? currentUiTheme.stepActive : 'step-off'}`}><span className="step-n">{needsShelves ? 3 : 2}</span><span>{tr('payment')}</span></button>
                  </div>

                  {activeStep === 'order' && (
                    <section className={`${currentUiTheme.cardBg} game-panel panel border panel-order`}>
                      <div className="order-head">
                        <div className={`customer-portrait mood-${mood}`}>
                          <Art kind="character" id={customerCharacter.id} extra={mood} emoji={currentCustomer.avatar} size={96} label={localCustomerName(language, customerIndex, currentCustomer)} eager />
                          <DhoniSail play={sail} />
                        </div>
                        <div className="order-who">
                          <span className="order-meta">{tr('customer')} #{customerIndex + 1} · {localShop(language, activeShop)}</span>
                          <h3 className="font-display">{localCustomerName(language, customerIndex, currentCustomer)}</h3>
                          <p className="order-story">{localCustomerStory(language, customerIndex, currentCustomer)}</p>
                        </div>
                        <span className="order-level">{tr('level')} {level}</span>
                      </div>
                      <div className={`${currentUiTheme.dialogueBg} bubble border`}>
                        <div className="bubble-label"><i className="fa-solid fa-comment-dots" aria-hidden="true"></i> {tr('orderPrompt')}</div>
                        <p className="bubble-text">“{localMission(language, currentMission)}”</p>
                      </div>
                      <div className="skill-row">
                        <div className="skill" title={localSkill(language, currentMission.skillName)}>
                          <i className="fa-solid fa-graduation-cap" aria-hidden="true"></i>
                          <span><b>{tr('curriculum')}</b> {localSkill(language, currentMission.skillName)}</span>
                        </div>
                        <button type="button" className="hint-btn" onClick={() => { playSound('hint'); setHintLevel(prev => Math.min(prev + 1, missionHints.length)); setStats(s => ({ ...s, hintsRequested: s.hintsRequested + 1 })); }}
                          disabled={hintLevel >= missionHints.length}>💡 {tr('hint')} ({hintLevel}/{missionHints.length})</button>
                      </div>
                      {latestHint && <div className="hint-line" aria-live="polite"><b>{tr('hint')} {hintLevel}:</b> {latestHint}</div>}
                      <div className="story-scene scene" aria-label={tr('myStall')}>
                        <StallView shop={activeShop} equipped={equipped} avatar={selectedAvatarObj} label={localShop(language, activeShop)} localUpgrade={(u) => localUpgrade(language, u)} compact />
                      </div>
                      <div className="game-actions actions">
                        <button type="button" onClick={() => { playSound('click'); setStoryStep(needsShelves ? 'shelves' : 'payment'); }}
                          className={`act act-main ${currentUiTheme.btnPrimary}`}><span>{tr(needsShelves ? 'toShelves' : 'toPayment')}</span> <i className="fa-solid fa-arrow-right" aria-hidden="true"></i></button>
                      </div>
                    </section>
                  )}

                  {needsShelves && storyStep === 'shelves' && (
                    <section className={`${currentUiTheme.cardBg} game-panel panel border panel-shelves`}>
                      <div className="panel-head">
                        <div><span className="panel-step">{tr('step2')}</span><h3 className="font-display">{tr('shelvesTitle')}</h3></div>
                        <div className="order-pill" title={localMission(language, currentMission)}>{currentMission.targetQty} × {localProduct(language, currentMission.item)}</div>
                      </div>
                      <div className={`${currentUiTheme.rackBg} game-shelf shelf border`}>
                        {activeShop.products.map(p => (
                          <button key={p.id} type="button" onClick={() => handleAddToBasket(p)} className={`${currentUiTheme.itemCard} game-product product border`}>
                            <Art kind="product" id={p.id} emoji={p.icon} size={56} />
                            <span className="product-name">{localProduct(language, p)}</span>
                            <span className="product-price">MVR {p.price.toFixed(2)}</span>
                          </button>
                        ))}
                      </div>
                      {/* The counting tray is the basket: tap an item in it to take it back out. */}
                      <div className={`${currentUiTheme.basketBg} game-tray game-basket tray-box border`}>
                        <div className="tray-head">
                          {ART.basketStates ? <img className="basket-art" src={basketUrl(basketState(basket.length, currentMission.targetQty || 6, ART.basketStates), 128)} alt="" width="44" height="44" /> : <span aria-hidden="true">🧺</span>}
                          <span className="tray-title">{tr('packed')}</span>
                          <span className="tray-count-label">{basket.length} / {currentMission.targetQty} {tr('selected')}</span>
                          {basket.length > 0 && <button type="button" onClick={() => setBasket([])} className="tray-clear">{tr('clear')}</button>}
                        </div>
                        <div className="tray-cells" style={{ '--cells': MAX_TRAY }}>
                          {Array.from({ length: MAX_TRAY }).map((_, idx) => {
                            const item = basket[idx];
                            const more = idx === MAX_TRAY - 1 && basket.length > MAX_TRAY ? basket.length - MAX_TRAY + 1 : 0;
                            return item
                              ? <button key={idx} type="button" className="tray-cell is-full" onClick={() => handleRemoveFromBasket(idx)} aria-label={`${tr('remove')} ${localProduct(language, item)}`}>
                                  <Art kind="product" id={item.id} emoji={item.icon} size={34} />{more > 0 && <span className="tray-more">+{more}</span>}
                                </button>
                              : <span key={idx} className="tray-cell" aria-hidden="true" />;
                          })}
                        </div>
                        {basket.length === 0 && <p className="tray-empty">{tr('emptyBasket')}</p>}
                      </div>
                      <div className="game-actions actions">
                        <button type="button" onClick={() => { playSound('click'); setStoryStep('order'); }} className={`act act-back ${currentUiTheme.btnSecondary}`}>{tr('backQuestion')}</button>
                        <button type="button" onClick={() => { playSound('click'); setStoryStep('payment'); }} className={`act act-main ${currentUiTheme.btnPrimary}`}>{tr('toPayment')} <i className="fa-solid fa-arrow-right" aria-hidden="true"></i></button>
                      </div>
                    </section>
                  )}

                  {storyStep === 'payment' && (
                    <section className={`${currentUiTheme.cardBg} game-panel game-payment panel border panel-pay`}>
                      <div className="panel-head">
                        <div><span className="panel-step">{needsShelves ? tr('step3') : tr('step2of2')}</span><h3 className="font-display">{tr('checkout')}</h3></div>
                        <QuestionPill text={localMission(language, currentMission)} label={tr('question')} />
                      </div>
                      {currentMission.type === 'count_items' ? (
                        <div className="count-checkout">
                          {ART.basketStates ? <img className="basket-art basket-big" src={basketUrl(basketState(basket.length, currentMission.targetQty || 6, ART.basketStates), 256)} alt="" width="120" height="120" /> : <div className="text-4xl">🧺</div>}
                          <h4>{tr('handBasket')}</h4>
                          <ul className="checkout-items" aria-label={tr('selectedItems')}>
                            {basket.slice(0, 12).map((item, index) => (
                              <li key={`${item.id}-${index}`} className="checkout-item" aria-label={localProduct(language, item)} title={localProduct(language, item)}>
                                <Art kind="product" id={item.id} emoji={item.icon} size={40} />
                              </li>
                            ))}
                            {basket.length > 12 && <li className="checkout-item checkout-more">+{basket.length - 12}</li>}
                          </ul>
                          <p className="checkout-line">{tr('packedIntro')} <strong>{basket.length} {localProduct(language, currentMission.item)}</strong> {tr('packedOutro')} {localCustomerName(language, customerIndex, currentCustomer)} · {tr('basketTotal')} MVR {basket.reduce((s, i) => s + i.price, 0).toFixed(2)}</p>
                        </div>
                      ) : (
                        <div className={`pay-body ${manipulative ? 'has-manip' : ''} view-${payView}`}>
                          {manipulative && <div className="pay-switch" role="tablist">
                            <button type="button" role="tab" aria-selected={payView === 'hands'} className={payView === 'hands' ? 'is-on' : ''} onClick={() => setPayView('hands')}>✋ {tr('handsOn')}</button>
                            <button type="button" role="tab" aria-selected={payView === 'keypad'} className={payView === 'keypad' ? 'is-on' : ''} onClick={() => setPayView('keypad')}>🔢 {tr('keypadTab')}{userAnswer ? ` · ${userAnswer}` : ''}</button>
                          </div>}
                          {manipulative && <div className="pay-hands manip-panel">
                            <div className="manip-title">✋ {tr('helper')}: {tr({ drawer: 'drawerTitle', scale: 'scaleTitle', slices: 'slicesTitle', 'trays-fill': 'traysTitle', 'trays-share': 'traysTitle' }[manipulative])}</div>
                            {manipulative === 'drawer' && <CashDrawer key={customerIndex} price={currentMission.params.price} paid={currentMission.params.paid} tr={tr}
                              onExact={(v) => applyManipulativeAnswer(v)} onMiss={(text) => { playSound('hint'); setMood('thinking'); setMessage({ type: 'error', text }); }} />}
                            {manipulative === 'scale' && <MarketScale key={customerIndex} kg={currentMission.params.kg} rate={currentMission.params.rate} item={manipItem} tr={tr} />}
                            {manipulative === 'slices' && <SliceBoard key={customerIndex} num={currentMission.params.num} den={currentMission.params.den} total={currentMission.params.total} tr={tr} onUse={applyManipulativeAnswer} />}
                            {manipulative === 'trays-fill' && <ShareTrays key={customerIndex} mode="fill" groups={currentMission.params.groups} per={currentMission.params.per} item={manipItem} tr={tr} onUse={applyManipulativeAnswer} />}
                            {manipulative === 'trays-share' && <ShareTrays key={customerIndex} mode="share" groups={currentMission.params.groups} total={currentMission.params.total} item={manipItem} tr={tr} onUse={applyManipulativeAnswer} />}
                          </div>}
                          <div className="pay-keys">{keypad}</div>
                        </div>
                      )}
                      <div className="game-actions actions">
                        <button type="button" onClick={() => { playSound('click'); setStoryStep(needsShelves ? 'shelves' : 'order'); }} className={`act act-back ${currentUiTheme.btnSecondary}`}>{tr(needsShelves ? 'backShelves' : 'backQuestion')}</button>
                        {completing
                          ? <button type="button" onClick={handleNextCustomer} className="act act-main act-next">{tr('nextCustomer')} <i className="fa-solid fa-arrow-right" aria-hidden="true"></i></button>
                          : <button type="button" onClick={handleVerifyAnswer} className={`act act-main ${currentUiTheme.btnPrimary}`}>{tr('checkAnswer')} ✨</button>}
                      </div>
                    </section>
                  )}
                </div>
              )}

              {mode === 'challenge' && (
                <section className={`${currentUiTheme.cardBg} panel panel-wide border panel-picnic`}>
                  <div className="panel-head">
                    <div className="panel-title-icon"><span aria-hidden="true">🧺</span><div><h2 className="font-display">{tr('picnicTitle')}</h2><p>{challengeGoal}</p></div></div>
                  </div>
                  <div className={`${currentUiTheme.rackBg} shelf border`}>
                    {activeShop.products.map(p => (
                      <button key={p.id} type="button" onClick={() => setChallengeBasket(prev => [...prev, p])} className={`${currentUiTheme.itemCard} product border`}>
                        <Art kind="product" id={p.id} emoji={p.icon} size={56} />
                        <span className="product-name">{localProduct(language, p)}</span>
                        <span className="product-price">MVR {p.price.toFixed(2)}</span>
                      </button>
                    ))}
                  </div>
                  <div className="tray-box picnic-basket border">
                    <div className="tray-head"><span className="tray-title">{tr('picnicItems')}</span><span className="tray-count-label">{tr('total')} MVR {challengeBasket.reduce((s, i) => s + i.price, 0).toFixed(2)}</span>
                      {challengeBasket.length > 0 && <button type="button" onClick={() => setChallengeBasket([])} className="tray-clear">{tr('clear')}</button>}</div>
                    <div className="chips">
                      {challengeBasket.slice(0, 6).map((item, idx) => (
                        <button key={idx} type="button" onClick={() => setChallengeBasket(prev => prev.filter((_, i) => i !== idx))} className="chip" aria-label={`${tr('remove')} ${localProduct(language, item)}`}>
                          <Art kind="product" id={item.id} emoji={item.icon} size={32} /><span>{localProduct(language, item)}</span><span className="chip-x">✕</span>
                        </button>
                      ))}
                      {challengeBasket.length > 6 && <span className="chip chip-more">+{challengeBasket.length - 6}</span>}
                    </div>
                  </div>
                  <div className="actions"><button type="button" onClick={submitPicnic} className={`act act-main ${currentUiTheme.btnPrimary}`}>{tr('submitPicnic')} 🧺</button></div>
                </section>
              )}

              {mode === 'decorator' && (
                <section className={`${currentUiTheme.cardBg} panel panel-wide border panel-decor`}>
                  <div className="panel-head">
                    <div><h2 className="font-display">{tr('decoratorTitle')}</h2><p>{tr('decoratorLead')}</p></div>
                    <div className="panel-coins">🪙 {coins} {tr('coins')}</div>
                  </div>
                  <div className="decorator-preview scene"><StallView shop={activeShop} equipped={equipped} avatar={selectedAvatarObj} label={tr('myStall')} localUpgrade={(u) => localUpgrade(language, u)} /></div>
                  <div className="upgrades">
                    {SHOP_UPGRADES.map(upgrade => {
                      const isBought = inventory.includes(upgrade.id);
                      const isEquipped = equipped[upgrade.type] === upgrade.id;
                      return (
                        <div key={upgrade.id} className="upgrade">
                          <span className="upgrade-icon" aria-hidden="true">{upgrade.icon}</span>
                          <span className="upgrade-name">{localUpgrade(language, upgrade)}</span>
                          <span className="upgrade-price">MVR {upgrade.price}</span>
                          {isBought
                            ? <button type="button" onClick={() => handleEquipItem(upgrade)} disabled={isEquipped} className={`upgrade-btn ${isEquipped ? 'is-on' : 'is-equip'}`}>{isEquipped ? `${tr('equipped')} ✓` : tr('equip')}</button>
                            : <button type="button" onClick={() => handleBuyUpgrade(upgrade)} className={`upgrade-btn ${currentUiTheme.btnPrimary}`}>{tr('buy')}</button>}
                        </div>
                      );
                    })}
                  </div>
                </section>
              )}

              {mode === 'dashboard' && (
                <section className={`${currentUiTheme.cardBg} panel panel-wide border panel-dash`}>
                  <div className="panel-head">
                    <div><h2 className="font-display">{tr('dashboardTitle')}</h2><p>{tr('dashboardLead')}</p></div>
                    <button type="button" onClick={handleResetProgress} className="reset-btn">{tr('resetProgress')}</button>
                  </div>
                  <div className="stats">
                    <div className="stat is-amber"><b>{stats.completedOrders}</b><span>{tr('completed')}</span></div>
                    <div className="stat is-green"><b>{stats.independentSuccess}</b><span>{tr('independent')}</span></div>
                    <div className="stat is-cyan"><b>{stats.hintsRequested}</b><span>{tr('hintsUsed')}</span></div>
                    <div className="stat is-purple"><b>{Object.values(stats.badgeCounts).filter(n => n > 0).length || earnedBadges.length}</b><span>{tr('badges')}</span></div>
                  </div>
                  <div className="level-path">
                    <h3>{tr('levelPath')}</h3>
                    <div className="level-row" aria-label={tr('levelPath')}>
                      {[1, 2, 3, 4, 5, 6].map(stage => <button key={stage} type="button" disabled={stage > level} onClick={() => { setLevel(stage); setBasket([]); setUserAnswer(''); setHintLevel(0); setStoryStep('order'); setMode('story'); }}
                        className={`level-dot ${stage === level ? 'is-now' : stage < level ? 'is-done' : ''}`} aria-label={`${tr('level')} ${stage}`}>{stage}</button>)}
                    </div>
                  </div>
                  <div className="badge-area">
                    <h3>{tr('badgeTitle')}</h3>
                    {Object.values(stats.badgeCounts).filter(n => n > 0).length === 0 && earnedBadges.length === 0
                      ? <p className="badge-none">{tr('noBadges')}</p>
                      : <div className="badge-grid">
                          {Object.entries(stats.badgeCounts).filter(([, n]) => n > 0).map(([id, n]) => {
                            const tier = badgeTier(n);
                            const name = earnedBadgeName(id) || id;
                            return <div key={id} className={`badge-card tier-ring-${tier}`} title={`${name} · ${tr(tier)} · ×${n}`}>
                              <Art kind="badge" id={id} extra={tier} emoji={name.split(' ').pop()} size={64} label={`${name} (${tr(tier)})`} />
                              <span className="badge-name">{name.replace(/\s\S+$/u, '')}</span>
                              <span className={`badge-tier tier-${tier}`}>×{n}</span>
                            </div>;
                          })}
                          {earnedBadges.filter(name => !Object.keys(stats.badgeCounts).some(id => earnedBadgeName(id) === name)).map((badge, idx) => (
                            <span key={idx} className={`${currentUiTheme.badgeBg} badge-legacy`}>{badge}</span>
                          ))}
                        </div>}
                  </div>
                </section>
              )}
            </main>
          </div>
        );
      }

/** The full question, kept to two lines in the header; tap to read it all. */
function QuestionPill({ text, label }) {
  const [open, setOpen] = React.useState(false);
  return <div className="question-pill-wrap">
    <button type="button" className="game-question question-pill" onClick={() => setOpen(o => !o)} aria-expanded={open}>{label}: “{text}”</button>
    {open && <div className="question-pop" role="dialog" aria-label={label} onClick={() => setOpen(false)}>
      <p>“{text}”</p><span className="question-pop-close">✕</span>
    </div>}
  </div>;
}
export default MainApp;
