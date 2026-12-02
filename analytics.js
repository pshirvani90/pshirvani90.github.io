(() => {
  'use strict';
  const id = 'G-8Z3G9QW3B1';
  const query = new URLSearchParams(location.search);
  const embedded = query.get('preview') === '1' && window.self !== window.top;
  if (embedded) {
    document.documentElement.classList.add('preview-embedded');
    document.addEventListener('keydown', event => {
      if (event.key === 'Escape') parent.postMessage({type:'portfolio-preview-close'}, location.origin);
    });
    document.addEventListener('click', event => {
      const link = event.target.closest('a[href]');
      if (!link || event.ctrlKey || event.metaKey || event.shiftKey) return;
      const url = new URL(link.href, location.href);
      if (url.origin === location.origin && url.pathname !== location.pathname) {
        event.preventDefault();
        parent.postMessage({type:'portfolio-preview-navigate', path:url.pathname + url.hash}, location.origin);
      }
    });
    return;
  }
  const OPT_OUT = 'portfolio_analytics_optout';
  const readOpt = () => {
    try { return localStorage.getItem(OPT_OUT); } catch { return null; }
  };
  const writeOpt = value => {
    try { localStorage.setItem(OPT_OUT, value); } catch {}
  };
  // Owner switches keep working: ?analytics=off stores the opt-out, ?analytics=on clears it.
  if (query.get('analytics') === 'off') writeOpt('1');
  if (query.get('analytics') === 'on') writeOpt('0');
  const stored = readOpt();
  let choice = stored === '1' ? 'denied' : stored === '0' ? 'granted' : 'unknown';
  const isLocal = ['localhost', '127.0.0.1', ''].includes(location.hostname);
  const debug = query.get('analytics_debug') === '1';
  // Public hosts use GA4 advanced consent mode. Unknown and granted visitors load
  // gtag.js. Storage stays denied until Accept, so a visitor who has not chosen
  // sends cookieless pings. A stored Accept is applied before the first hit.
  // Decline, ?analytics=off, and localhost stay fully blocked.
  const sendAnalytics = choice !== 'denied' && !isLocal;
  window.dataLayer = window.dataLayer || [];
  window.gtag = window.gtag || function() { window.dataLayer.push(arguments); };
  if (sendAnalytics) {
    gtag('consent', 'default', {
      ad_storage: 'denied',
      ad_user_data: 'denied',
      ad_personalization: 'denied',
      analytics_storage: 'denied',
      functionality_storage: 'denied',
      personalization_storage: 'denied',
      security_storage: 'granted'
    });
    if (choice === 'granted') gtag('consent', 'update', {analytics_storage: 'granted'});
  } else {
    window['ga-disable-' + id] = true;
  }
  const caseNames = {
    'persil.html':'Persil', 'pril.html':'Pril', 'samsung.html':'Samsung',
    'trade-collective.html':'B2B Marketing', 'taiste.html':'T(AI)STE Studio',
    'campaigns.html':'More Campaign Work', 'strategy.html':'Strategy Projects',
    'analytics.html':'Marketing Analytics', 'academic.html':'Academic Case Studies',
    'campaigniq.html':'CampaignIQ', 'paid-media.html':'Digital Campaign & Paid Media',
    'crm-journey.html':'CRM, Email Marketing & Customer Journey'
  };
  const file = location.pathname.split('/').pop() || 'index.html';
  const cleanLocation = new URL(location.origin + location.pathname);
  ['utm_source','utm_medium','utm_campaign','utm_content','utm_term'].forEach(key => {
    const value = query.get(key);
    if (value) cleanLocation.searchParams.set(key, value);
  });
  const track = (name, parameters = {}) => {
    if (choice === 'denied' || isLocal) return;
    gtag('event', name, {page_path:location.pathname, ...parameters, ...(debug ? {debug_mode:true} : {})});
  };
  window.portfolioTrack = track;
  if (sendAnalytics) {
    gtag('js', new Date());
    gtag('config', id, {page_location:cleanLocation.href, ...(debug ? {debug_mode:true} : {})});
    const script = document.createElement('script');
    script.async = true;
    script.src = 'https://www.googletagmanager.com/gtag/js?id=' + id;
    (document.head || document.documentElement).append(script);
  }
  const fileNameOf = url => {
    try { return decodeURIComponent(url.pathname.split('/').pop() || ''); }
    catch { return url.pathname.split('/').pop() || ''; }
  };
  const isDocument = url => url.origin === location.origin && /\.(pdf|docx?|pptx?|xlsx?|csv)$/i.test(url.pathname);
  function bindTracking() {
    if (bindTracking.done) return;
    bindTracking.done = true;
    if (caseNames[file]) track('case_view', {case_name:caseNames[file]});
    const recent = new Map();
    document.addEventListener('click', event => {
      const link = event.target.closest('a[href]');
      if (!link) return;
      let url;
      try { url = new URL(link.href, location.href); } catch { return; }
      const placement = link.closest('.site-nav') ? 'navigation' : link.closest('footer') ? 'footer' : 'content';
      let name;
      const params = {link_placement:placement};
      if (link.matches('.home-banner a.home-iq-button') && url.origin === location.origin && url.pathname === location.pathname && url.hash === '#professional-work') name = 'explore_work_click';
      else if (url.protocol === 'mailto:') name = 'contact_email';
      else if (url.protocol === 'tel:') name = 'contact_phone';
      else if (/(^|\.)linkedin\.com$/.test(url.hostname)) name = 'linkedin_click';
      else if (url.origin === location.origin && url.pathname.startsWith('/campaign-analyzer')) name = 'campaigniq_click';
      else if (url.origin === location.origin && /\.(pdf|docx?)$/i.test(url.pathname) && /resume|cv/i.test(url.pathname)) name = 'resume_download';
      else if (isDocument(url)) {
        name = 'file_download';
        params.file_name = fileNameOf(url);
        params.link_url = url.href;
      } else if ((url.protocol === 'http:' || url.protocol === 'https:') && url.origin !== location.origin) {
        name = 'outbound_click';
        params.link_url = url.href;
        params.link_domain = url.hostname.replace(/^www\./, '');
      }
      if (!name) return;
      const dedupeKey = (name === 'outbound_click' || name === 'file_download')
        ? name + '|' + (params.link_url || params.file_name || params.section_name || '')
        : name;
      if (Date.now() - (recent.get(dedupeKey) || 0) < 1000) return;
      recent.set(dedupeKey, Date.now());
      track(name, params);
    });
    document.addEventListener('portfolio:preview', event => {
      const label = event.detail.caseName.replace(/^HENKEL\s*\|\s*/i, '');
      const caseName = caseNames[event.detail.casePath] || Object.values(caseNames).find(name => name.toLowerCase() === label.toLowerCase()) || label;
      track('case_preview', {case_name:caseName});
    });
    const sections = {
      about:'About', 'professional-work':'Professional Experience', projects:'Independent Projects',
      capabilities:'Capabilities', 'brand-planning':'Pril Strategy', 'annual-social-strategy':'Pril Annual Social Strategy',
      'loyalty-program':'Pril Loyalty Program', 'henkel-ecommerce':'Henkel E-commerce Strategy',
      'partner-invitation':'Partner Invitation',
      audience:'Audience Strategy', structure:'Campaign Structure', creative:'Creative Testing',
      budget:'Budget', tracking:'Conversion Tracking', kpis:'KPI Targets', optimization:'Optimization', 'looker-studio':'Built in Looker Studio',
      journey:'Journey Map', segmentation:'Segmentation', scoring:'Lead Scoring', flows:'Email and SMS Flows', 'email-marketing':'Email Marketing', 'hubspot-build':'Built in HubSpot',
      personalization:'Personalization', tests:'Test Plan', measurement:'Measurement'
    };
    if ('IntersectionObserver' in window) {
      const timers = new Map();
      const sectionObserver = new IntersectionObserver(entries => entries.forEach(entry => {
        const target = entry.target;
        if (entry.isIntersecting && document.visibilityState === 'visible') {
          if (timers.has(target)) return;
          timers.set(target, setTimeout(() => {
            if (document.visibilityState === 'visible') {
              track('section_view', {section_name:target.dataset.analyticsSection});
              sectionObserver.unobserve(target);
            }
            timers.delete(target);
          }, 1500));
        } else {
          clearTimeout(timers.get(target));
          timers.delete(target);
        }
      }), {threshold:0.5});
      Object.entries(sections).forEach(([sectionId, label]) => {
        const section = document.getElementById(sectionId);
        if (!section) return;
        const target = section.querySelector('h2,h3,p') || section;
        target.dataset.analyticsSection = label;
        sectionObserver.observe(target);
      });
    }
    const depths = new Set();
    let scheduled = false;
    const measureDepth = () => {
      scheduled = false;
      if (document.visibilityState !== 'visible') return;
      const available = document.documentElement.scrollHeight - innerHeight;
      if (available <= 0) return;
      const depth = Math.min(100, Math.round(scrollY / available * 100));
      [25,50,75].forEach(percent => {
        if (depth >= percent && !depths.has(percent)) {
          depths.add(percent); track('portfolio_scroll', {percent_scrolled:percent});
        }
      });
    };
    addEventListener('scroll', () => {
      if (!scheduled) { scheduled = true; requestAnimationFrame(measureDepth); }
    }, {passive:true});
    document.querySelectorAll('video').forEach((video,index) => {
      let interacted = false, videoStarted = false;
      const progress = new Set();
      const title = video.getAttribute('aria-label') || `${caseNames[file] || 'Portfolio'} video ${index + 1}`;
      const start = () => {
        if (videoStarted || !interacted || document.visibilityState !== 'visible') return;
        videoStarted = true;
        track('portfolio_video_start', {video_title:title});
      };
      const interact = () => {
        interacted = true;
        if (!video.paused) start();
      };
      video.addEventListener('pointerdown', interact);
      video.addEventListener('keydown', interact);
      video.addEventListener('play', start);
      video.addEventListener('timeupdate', () => {
        if (!videoStarted || video.seeking || video.paused || !isFinite(video.duration)) return;
        const percent = video.currentTime / video.duration * 100;
        [25,50,75].forEach(point => {
          if (percent >= point && !progress.has(point)) {
            progress.add(point); track('portfolio_video_progress', {video_title:title, video_percent:point});
          }
        });
      });
      video.addEventListener('ended', () => {
        if (videoStarted && !progress.has(100)) {
          progress.add(100); track('portfolio_video_complete', {video_title:title});
        }
      });
    });
  }
  const showOwnerNotice = () => {
    if (!query.has('analytics')) return;
    const excluded = choice !== 'granted' || isLocal;
    const notice = document.createElement('aside');
    notice.className = 'analytics-owner-notice';
    notice.setAttribute('role', 'status');
    notice.append(document.createTextNode(excluded ? 'Your visits in this browser are excluded from portfolio analytics. ' : 'Portfolio analytics is enabled in this browser. '));
    const change = document.createElement('a');
    change.textContent = excluded ? 'Enable analytics' : 'Exclude my visits';
    change.href = location.pathname + '?analytics=' + (excluded ? 'on' : 'off');
    notice.append(change);
    document.body.append(notice);
  };
  const dismissBanner = banner => {
    banner.remove();
    const main = document.getElementById('main');
    if (!main) return;
    if (!main.hasAttribute('tabindex')) main.setAttribute('tabindex', '-1');
    main.focus({preventScroll:true});
  };
  const showBanner = () => {
    if (document.querySelector('.analytics-consent')) return;
    const banner = document.createElement('div');
    banner.className = 'analytics-consent';
    banner.setAttribute('role', 'dialog');
    banner.setAttribute('aria-modal', 'false');
    banner.setAttribute('aria-labelledby', 'analytics-consent-title');
    banner.setAttribute('aria-describedby', 'analytics-consent-text');
    banner.tabIndex = -1;
    const title = document.createElement('h2');
    title.id = 'analytics-consent-title';
    title.textContent = 'Analytics on this site';
    const text = document.createElement('p');
    text.id = 'analytics-consent-text';
    text.textContent = 'Before you choose, this site sends Google Analytics anonymous, cookieless measurement pings. No analytics cookies are set, and no identifiers are stored. Accept allows analytics cookies for fuller measurement. Decline, or ?analytics=off, stops all analytics. No advertising cookies.';
    const privacy = document.createElement('a');
    privacy.href = 'privacy.html';
    privacy.textContent = 'Privacy details';
    const actions = document.createElement('div');
    actions.className = 'analytics-consent-actions';
    const decline = document.createElement('button');
    decline.type = 'button';
    decline.className = 'analytics-consent-decline';
    decline.textContent = 'Decline';
    const accept = document.createElement('button');
    accept.type = 'button';
    accept.className = 'analytics-consent-accept';
    accept.textContent = 'Accept';
    decline.addEventListener('click', () => {
      choice = 'denied';
      writeOpt('1');
      window['ga-disable-' + id] = true;
      dismissBanner(banner);
    });
    accept.addEventListener('click', () => {
      choice = 'granted';
      writeOpt('0');
      dismissBanner(banner);
      if (!isLocal) gtag('consent', 'update', {analytics_storage: 'granted'});
    });
    actions.append(decline, accept);
    const copy = document.createElement('div');
    copy.className = 'analytics-consent-copy';
    copy.append(title, text);
    banner.append(copy, actions, privacy);
    document.body.append(banner);
    banner.focus({preventScroll:true});
  };
  const ready = () => {
    showOwnerNotice();
    if ((choice === 'unknown' || choice === 'granted') && !isLocal) bindTracking();
    if (choice === 'unknown') showBanner();
  };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', ready, {once:true});
  else ready();
})();
