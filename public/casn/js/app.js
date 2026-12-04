/* Utilitas bersama: elemen, penyimpanan, data, dan penilaian.
   Dimuat setelah js/config.js dan kedua berkas data. */
(function () {
  'use strict';

  var cfg = window.SKD_CONFIG || {
    examDate: '',
    durationMinutes: 100,
    pointsPerCorrect: 5,
    totalPassing: 311,
    practiceCounts: [10, 20, 40],
    sections: {}
  };

  var KEYS = {
    examDate: 'casn2026.tanggalUjian',
    belajar: 'casn2026.belajar',
    latihanCurrent: 'casn2026.latihan.berjalan',
    latihanHistory: 'casn2026.latihan.riwayat',
    tryoutCurrent: 'casn2026.tryout.berjalan',
    tryoutHistory: 'casn2026.tryout.riwayat',
    checklistDates: 'casn2026.checklist.tanggal',
    checklistSteps: 'casn2026.checklist.tahapan',
    checklistDocs: 'casn2026.checklist.dokumen'
  };

  function $(selector, root) {
    return (root || document).querySelector(selector);
  }

  function $$(selector, root) {
    return Array.prototype.slice.call((root || document).querySelectorAll(selector));
  }

  function el(tag, props, children) {
    var node = document.createElement(tag);
    if (props) {
      Object.keys(props).forEach(function (key) {
        var value = props[key];
        if (value === null || value === undefined || value === false) return;
        if (key === 'class') node.className = value;
        else if (key === 'text') node.textContent = value;
        else if (key === 'dataset') {
          Object.keys(value).forEach(function (name) {
            node.dataset[name] = value[name];
          });
        } else if (key.indexOf('on') === 0 && typeof value === 'function') {
          node.addEventListener(key.slice(2).toLowerCase(), value);
        } else if (value === true) {
          node.setAttribute(key, '');
        } else {
          node.setAttribute(key, String(value));
        }
      });
    }
    appendChildren(node, children);
    return node;
  }

  function appendChildren(node, children) {
    if (children === null || children === undefined) return;
    var list = Array.isArray(children) ? children : [children];
    list.forEach(function (child) {
      if (child === null || child === undefined || child === false) return;
      node.appendChild(typeof child === 'string' ? document.createTextNode(child) : child);
    });
  }

  function clear(node) {
    while (node.firstChild) node.removeChild(node.firstChild);
    return node;
  }

  var store = {
    get: function (key, fallback) {
      try {
        var value = window.localStorage.getItem(key);
        if (value === null) return fallback;
        return JSON.parse(value);
      } catch (error) {
        return fallback;
      }
    },
    set: function (key, value) {
      try {
        window.localStorage.setItem(key, JSON.stringify(value));
        return true;
      } catch (error) {
        return false;
      }
    },
    remove: function (key) {
      try {
        window.localStorage.removeItem(key);
      } catch (error) {
        /* penyimpanan tidak tersedia, halaman tetap berjalan */
      }
    }
  };

  function parseDate(value) {
    if (!value) return null;
    var date = /^\d{4}-\d{2}-\d{2}$/.test(value)
      ? new Date(value + 'T00:00:00')
      : new Date(value);
    return isNaN(date.getTime()) ? null : date;
  }

  var format = {
    date: function (value) {
      var date = parseDate(value);
      if (!date) return 'Belum diatur';
      return date.toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' });
    },
    longDate: function (value) {
      var date = parseDate(value);
      if (!date) return 'Belum diatur';
      return date.toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' });
    },
    dateTime: function (value) {
      var date = parseDate(value);
      if (!date) return 'Belum ada';
      return date.toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' }) +
        ', ' + date.toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' });
    },
    number: function (value) {
      return (Number(value) || 0).toLocaleString('id-ID');
    }
  };

  var _questions = null;
  var _questionMap = null;

  function normalizeQuestions() {
    var source = window.SKD_QUESTIONS;
    var list = source && Array.isArray(source.questions) ? source.questions : [];
    var seen = {};
    var rows = [];

    list.forEach(function (q) {
      if (!q || typeof q.id !== 'string' || !q.id || seen[q.id]) return;
      if (!cfg.sections || !cfg.sections[q.section]) return;
      if (typeof q.question !== 'string' || !q.question.trim()) return;
      if (!Array.isArray(q.options) || q.options.length < 2) return;

      var keys = {};
      var optionsOk = q.options.every(function (option) {
        if (!option || typeof option.key !== 'string' || !option.key) return false;
        if (keys[option.key]) return false;
        if (typeof option.text !== 'string' || !option.text.trim()) return false;
        keys[option.key] = true;
        return true;
      });
      if (!optionsOk) return;

      if (q.section === 'TKP') {
        var scoresOk = q.options.every(function (option) {
          return typeof option.score === 'number' &&
            isFinite(option.score) && option.score >= 1 && option.score <= 5;
        });
        if (!scoresOk) return;
      } else if (!keys[q.answer]) {
        return;
      }

      seen[q.id] = true;
      rows.push({
        id: q.id,
        section: q.section,
        topic: typeof q.topic === 'string' && q.topic.trim() ? q.topic : 'Umum',
        difficulty: typeof q.difficulty === 'string' ? q.difficulty : '',
        question: q.question,
        options: q.options.map(function (option) {
          return {
            key: option.key,
            text: option.text,
            score: typeof option.score === 'number' ? option.score : null
          };
        }),
        answer: q.section === 'TKP' ? null : q.answer,
        explanation: typeof q.explanation === 'string' && q.explanation.trim()
          ? q.explanation
          : 'Pembahasan belum tersedia.'
      });
    });

    return rows;
  }

  function questions() {
    if (_questions === null) {
      _questions = normalizeQuestions();
      _questionMap = {};
      _questions.forEach(function (q) { _questionMap[q.id] = q; });
    }
    return _questions;
  }

  function questionMap() {
    questions();
    return _questionMap;
  }

  function topicKey(section, topic) {
    return section + '--' + String(topic).toLowerCase()
      .replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');
  }

  function sectionKeys() {
    return Object.keys(cfg.sections || {});
  }

  function sectionMeta(key) {
    var meta = (cfg.sections || {})[key] || { name: key, count: 0, passing: 0 };
    var max = (Number(meta.count) || 0) * (Number(cfg.pointsPerCorrect) || 5);
    return {
      key: key,
      name: meta.name || key,
      count: Number(meta.count) || 0,
      passing: Number(meta.passing) || 0,
      max: max
    };
  }

  var _materi = null;

  function materi() {
    if (_materi !== null) return _materi;
    var raw = window.SKD_MATERI;
    var sections = [];
    if (raw && Array.isArray(raw.sections)) {
      raw.sections.forEach(function (section) {
        if (!section || !section.id || !Array.isArray(section.topics)) return;
        var topics = section.topics.filter(function (topic) {
          return topic && topic.id && topic.name;
        }).map(function (topic) {
          return {
            id: topic.id,
            name: topic.name,
            summary: typeof topic.summary === 'string' ? topic.summary : '',
            points: Array.isArray(topic.points) ? topic.points : [],
            pitfalls: Array.isArray(topic.pitfalls) ? topic.pitfalls : []
          };
        });
        if (!topics.length) return;
        sections.push({
          id: section.id,
          name: section.name || section.id.toUpperCase(),
          fullName: section.fullName || section.name || section.id.toUpperCase(),
          topics: topics
        });
      });
    }
    _materi = {
      sections: sections,
      timeline: raw && Array.isArray(raw.timeline) ? raw.timeline.filter(function (step) {
        return step && step.id && step.name;
      }) : [],
      documents: raw && Array.isArray(raw.documents) ? raw.documents.filter(function (doc) {
        return doc && doc.id && doc.name;
      }) : []
    };
    return _materi;
  }

  function findOption(q, key) {
    if (!q || !key) return null;
    for (var i = 0; i < q.options.length; i += 1) {
      if (q.options[i].key === key) return q.options[i];
    }
    return null;
  }

  function maxPoints(q) {
    if (!q) return 0;
    if (q.section !== 'TKP') return Number(cfg.pointsPerCorrect) || 5;
    return q.options.reduce(function (best, option) {
      var score = typeof option.score === 'number' ? option.score : 0;
      return Math.max(best, score);
    }, 0);
  }

  function points(q, key) {
    var option = findOption(q, key);
    if (!option) return 0;
    if (q.section === 'TKP') return typeof option.score === 'number' ? option.score : 0;
    return key === q.answer ? (Number(cfg.pointsPerCorrect) || 5) : 0;
  }

  function bestKeys(q) {
    if (!q) return [];
    if (q.section !== 'TKP') return q.answer ? [q.answer] : [];
    var best = maxPoints(q);
    return q.options.filter(function (option) { return option.score === best; })
      .map(function (option) { return option.key; });
  }

  function grade(entries) {
    var sections = {};
    sectionKeys().forEach(function (key) {
      sections[key] = { score: 0, max: 0, count: 0, answered: 0 };
    });

    entries.forEach(function (entry) {
      var q = entry.q;
      var bucket = sections[q.section];
      if (!bucket) return;
      bucket.score += points(q, entry.selected);
      bucket.max += maxPoints(q);
      bucket.count += 1;
      if (entry.selected) bucket.answered += 1;
    });

    var total = 0;
    var max = 0;
    var allPass = true;
    var seenSections = 0;
    sectionKeys().forEach(function (key) {
      var bucket = sections[key];
      total += bucket.score;
      max += bucket.max;
      if (bucket.count > 0) {
        seenSections += 1;
        if (bucket.score < sectionMeta(key).passing) allPass = false;
      }
    });

    return {
      sections: sections,
      total: total,
      max: max,
      passed: seenSections === sectionKeys().length && allPass && total >= (Number(cfg.totalPassing) || 0)
    };
  }

  function reasons(result) {
    var list = [];
    sectionKeys().forEach(function (key) {
      var meta = sectionMeta(key);
      var score = result.sections[key] ? result.sections[key].score : 0;
      if (score < meta.passing) {
        list.push(key + ' kurang ' + (meta.passing - score) + ' poin dari ambang batas ' + meta.passing + '.');
      }
    });
    if (list.length === 0 && result.total < (Number(cfg.totalPassing) || 0)) {
      list.push('Skor total kurang ' + ((Number(cfg.totalPassing) || 0) - result.total) + ' poin dari ambang batas ' + (Number(cfg.totalPassing) || 0) + '.');
    }
    return list;
  }

  function shuffle(list) {
    var copy = list.slice();
    for (var i = copy.length - 1; i > 0; i -= 1) {
      var j = Math.floor(Math.random() * (i + 1));
      var temp = copy[i];
      copy[i] = copy[j];
      copy[j] = temp;
    }
    return copy;
  }

  function pushHistory(key, record) {
    var history = store.get(key, []);
    if (!Array.isArray(history)) history = [];
    history.push(record);
    if (history.length > 50) history = history.slice(history.length - 50);
    store.set(key, history);
  }

  function appendInline(parent, text) {
    var parts = String(text).split(/(\*\*[^*]+\*\*)/g);
    parts.forEach(function (part) {
      if (!part) return;
      if (part.indexOf('**') === 0 && part.lastIndexOf('**') === 2) {
        parent.appendChild(el('strong', { text: part.slice(2, -2) }));
      } else {
        parent.appendChild(document.createTextNode(part));
      }
    });
  }

  function renderProse(container, text) {
    var blocks = String(text || '').split(/\n{2,}/);
    blocks.forEach(function (block) {
      var lines = block.split('\n').filter(function (line) { return line.trim() !== ''; });
      if (!lines.length) return;
      var isList = lines.every(function (line) { return line.trim().indexOf('- ') === 0; });
      if (isList) {
        var ul = el('ul', { class: 'prose-list' });
        lines.forEach(function (line) {
          var li = el('li');
          appendInline(li, line.trim().slice(2));
          ul.appendChild(li);
        });
        container.appendChild(ul);
      } else {
        var p = el('p');
        lines.forEach(function (line, index) {
          if (index > 0) p.appendChild(el('br'));
          appendInline(p, line);
        });
        container.appendChild(p);
      }
    });
  }

  function empty(container, title, text, action) {
    clear(container);
    var box = el('div', { class: 'empty' }, [
      el('h2', { text: title }),
      el('p', { text: text })
    ]);
    if (action) {
      box.appendChild(el('a', {
        class: 'btn btn-primary',
        href: action.href,
        text: action.label
      }));
    }
    container.appendChild(box);
    return box;
  }

  function meter(value, max, passing) {
    var width = max > 0 ? Math.max(0, Math.min(100, (value / max) * 100)) : 0;
    var mark = max > 0 ? Math.max(0, Math.min(100, (passing / max) * 100)) : 0;
    var track = el('div', {
      class: 'meter' + (value >= passing ? ' is-pass' : ' is-fail'),
      role: 'img',
      'aria-label': 'Skor ' + value + ' dari maksimum ' + max + ', ambang batas ' + passing
    }, [el('span', { style: 'width:' + width + '%' })]);
    if (passing > 0 && passing <= max) {
      track.appendChild(el('i', { class: 'meter-mark', style: 'left:' + mark + '%' }));
    }
    return track;
  }

  function badge(text, kind) {
    return el('span', { class: 'badge ' + (kind || 'badge-neutral'), text: text });
  }

  function sectionBadge(section) {
    return el('span', {
      class: 'badge badge-section badge-' + section.toLowerCase(),
      text: section
    });
  }

  function queryParam(name) {
    return new URLSearchParams(window.location.search).get(name);
  }

  function link(page, params) {
    var url = new URLSearchParams();
    Object.keys(params || {}).forEach(function (key) {
      if (params[key] !== null && params[key] !== undefined && params[key] !== '') {
        url.set(key, params[key]);
      }
    });
    var query = url.toString();
    return page + (query ? '?' + query : '');
  }

  window.App = {
    config: cfg,
    keys: KEYS,
    $: $,
    $$: $$,
    el: el,
    clear: clear,
    store: store,
    format: format,
    questions: questions,
    questionMap: questionMap,
    materi: materi,
    sectionKeys: sectionKeys,
    sectionMeta: sectionMeta,
    topicKey: topicKey,
    scoring: {
      points: points,
      bestKeys: bestKeys,
      maxPoints: maxPoints,
      grade: grade,
      reasons: reasons
    },
    shuffle: shuffle,
    pushHistory: pushHistory,
    renderProse: renderProse,
    empty: empty,
    meter: meter,
    badge: badge,
    sectionBadge: sectionBadge,
    queryParam: queryParam,
    link: link
  };
})();
