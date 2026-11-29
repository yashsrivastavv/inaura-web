import './styles/global.css';
import './styles/typography.css';
import './styles/layout.css';
import './styles/components.css';
import './styles/sections.css';
import './styles/pharma.css';
import './styles/animations.css';
import './styles/responsive.css';

import { ticker } from './engine/timeline';
import { initScroll, remeasure } from './engine/scroll';
import { initStage } from './engine/stage';
import { initReveals, initParallax } from './engine/transitions';
import { initNavigation } from './components/navigation';
import { initHero } from './components/hero';
import { initServices } from './components/services';
import { initProducts } from './components/products';
import { initIngredients } from './components/ingredients';
import { initProcess } from './components/process';
import { initWhy } from './components/why';
import { initContact } from './components/contact';
import { initPharma } from './components/pharma';

const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
const lowPower = matchMedia('(max-width: 760px), (pointer: coarse)').matches;
if (reduced) document.documentElement.classList.add('reduced');

initScroll();
initStage({ reducedMotion: reduced, lowPower });
initNavigation();
initContact();
initHero(reduced);
initServices(reduced);
initProducts(reduced);
initIngredients(reduced);
initProcess(reduced);
initWhy(reduced);
initPharma(reduced);
initReveals(reduced);
initParallax(reduced);

document.querySelectorAll('[data-year]').forEach((el) => (el.textContent = String(new Date().getFullYear())));

remeasure();
ticker.start();
