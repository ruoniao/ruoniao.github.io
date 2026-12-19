(() => {
  const tree = document.querySelector('#knowledge-tree');
  const source = tree?.dataset.source;
  if (!tree || !source) return;

  const title = document.querySelector('#detail-title');
  const breadcrumb = document.querySelector('#detail-breadcrumb');
  const summary = document.querySelector('#detail-summary');
  const childList = document.querySelector('#detail-children');
  const childSection = document.querySelector('#detail-child-section');
  const postList = document.querySelector('#detail-posts');
  const radialMap = document.querySelector('#radial-map');
  const radialEdges = document.querySelector('#radial-edges');
  const radialNodes = document.querySelector('#radial-nodes');
  const radialStatus = document.querySelector('#radial-status');
  const radialViewport = document.querySelector('.radial-map-scroll');
  const viewToggle = document.querySelector('#map-view-toggle');
  const workspace = document.querySelector('.knowledge-workspace');
  const splitter = document.querySelector('#map-splitter');
  const posts = JSON.parse(document.querySelector('#knowledge-posts')?.textContent || '[]');
  let currentButton = null;
  let radialController = null;
  const viewKey = 'knowledge-map-view-v1';

  function setMapView(next, persist = true) {
    const view = next === 'outline' ? 'outline' : 'radial';
    document.documentElement.dataset.mapView = view;
    viewToggle.textContent = view === 'radial' ? '目录视图' : '图谱视图';
    viewToggle.setAttribute('aria-label', view === 'radial' ? '切换到目录视图' : '切换到图谱视图');
    if (persist) {
      try { localStorage.setItem(viewKey, view); } catch (_) {}
    }
    if (view === 'radial') requestAnimationFrame(() => radialController?.fit());
  }

  setMapView(document.documentElement.dataset.mapView, false);
  viewToggle.addEventListener('click', () => {
    setMapView(document.documentElement.dataset.mapView === 'radial' ? 'outline' : 'radial');
  });

  const panelWidthKey = 'knowledge-map-panel-width-v1';
  function setPanelWidth(value, persist = false) {
    if (!workspace || !splitter || innerWidth <= 860) return;
    const bounds = workspace.getBoundingClientRect();
    const referenceWidth = bounds.width || document.querySelector('.site-main')?.clientWidth || 1056;
    const maximum = Math.min(480, Math.floor(referenceWidth * .46));
    const width = Math.max(240, Math.min(maximum, Math.round(value)));
    workspace.style.setProperty('--tree-panel-width', `${width}px`);
    splitter.setAttribute('aria-valuemax', String(maximum));
    splitter.setAttribute('aria-valuenow', String(width));
    if (persist) {
      try { localStorage.setItem(panelWidthKey, String(width)); } catch (_) {}
    }
  }

  try { setPanelWidth(Number(localStorage.getItem(panelWidthKey)) || 300); }
  catch (_) { setPanelWidth(300); }

  splitter?.addEventListener('pointerdown', event => {
    if (innerWidth <= 860) return;
    event.preventDefault();
    splitter.setPointerCapture(event.pointerId);
    workspace.classList.add('is-resizing');
  });
  splitter?.addEventListener('pointermove', event => {
    if (!splitter.hasPointerCapture(event.pointerId)) return;
    setPanelWidth(event.clientX - workspace.getBoundingClientRect().left);
  });
  splitter?.addEventListener('pointerup', event => {
    if (!splitter.hasPointerCapture(event.pointerId)) return;
    splitter.releasePointerCapture(event.pointerId);
    workspace.classList.remove('is-resizing');
    setPanelWidth(parseFloat(getComputedStyle(workspace).getPropertyValue('--tree-panel-width')), true);
  });
  splitter?.addEventListener('keydown', event => {
    if (!['ArrowLeft', 'ArrowRight', 'Home'].includes(event.key)) return;
    event.preventDefault();
    const current = parseFloat(getComputedStyle(workspace).getPropertyValue('--tree-panel-width')) || 300;
    setPanelWidth(event.key === 'Home' ? 300 : current + (event.key === 'ArrowLeft' ? -16 : 16), true);
  });
  addEventListener('resize', () => setPanelWidth(parseFloat(getComputedStyle(workspace).getPropertyValue('--tree-panel-width')) || 300));

  const clean = value => value.toLowerCase().replace(/[\s·()（）/_.，、：:0-9-]/g, '');
  const relatedPosts = node => {
    const key = clean(node.title);
    const exact = posts.filter(post => {
      const postKey = clean(post.title);
      return key.length > 1 && (postKey.includes(key) || key.includes(postKey));
    });
    return (exact.length ? exact : posts).slice(0, 4);
  };

  function selectNode(node, path, button) {
    if (currentButton) currentButton.removeAttribute('aria-current');
    currentButton = button;
    button.setAttribute('aria-current', 'true');
    breadcrumb.textContent = path.join(' / ');
    title.textContent = node.title;
    summary.textContent = `“${node.title}”位于 ${path.slice(0, -1).join(' → ') || '知识图谱'}。这里用于整理这一主题下的概念、实践与相关笔记。`;

    childList.replaceChildren();
    childSection.hidden = node.children.length === 0;
    node.children.forEach(child => {
      const item = document.createElement('li');
      item.textContent = child.title;
      childList.append(item);
    });

    postList.replaceChildren();
    relatedPosts(node).forEach(post => {
      const item = document.createElement('li');
      const link = document.createElement('a');
      link.href = post.url;
      link.textContent = post.title;
      item.append(link);
      postList.append(item);
    });
  }

  function renderNode(node, path, depth) {
    const item = document.createElement('li');
    item.className = 'mind-branch';
    const row = document.createElement('div');
    row.className = 'mind-row';
    const nextPath = [...path, node.title];
    const hasChildren = node.children.length > 0;

    if (hasChildren) {
      const toggle = document.createElement('button');
      toggle.className = 'mind-toggle';
      toggle.type = 'button';
      toggle.textContent = depth < 2 ? '−' : '+';
      toggle.setAttribute('aria-label', `${depth < 2 ? '收起' : '展开'} ${node.title}`);
      toggle.setAttribute('aria-expanded', String(depth < 2));
      row.append(toggle);
      const children = document.createElement('ul');
      children.className = 'mind-children';
      children.hidden = depth >= 2;
      node.children.forEach(child => children.append(renderNode(child, nextPath, depth + 1)));
      toggle.addEventListener('click', () => {
        children.hidden = !children.hidden;
        toggle.textContent = children.hidden ? '+' : '−';
        toggle.setAttribute('aria-expanded', String(!children.hidden));
        toggle.setAttribute('aria-label', `${children.hidden ? '展开' : '收起'} ${node.title}`);
      });
      item.append(row, children);
    } else {
      const spacer = document.createElement('span');
      spacer.className = 'mind-toggle-spacer';
      row.append(spacer);
      item.append(row);
    }

    const button = document.createElement('button');
    button.className = 'mind-node';
    button.type = 'button';
    button.dataset.depth = depth;
    button.textContent = node.title;
    button.addEventListener('click', () => selectNode(node, nextPath, button));
    row.append(button);
    return item;
  }

  function renderRadial(rootNode) {
    if (!radialMap || !radialEdges || !radialNodes || !radialViewport) return null;

    const svgNS = 'http://www.w3.org/2000/svg';
    const palette = [
      { strong: '#2563eb', soft: '#eff6ff', line: '#a9c4fb' },
      { strong: '#0f766e', soft: '#f0fdfa', line: '#8ed5ca' },
      { strong: '#b45309', soft: '#fffbeb', line: '#ecc97d' },
      { strong: '#be185d', soft: '#fdf2f8', line: '#f0a9c8' },
      { strong: '#6d28d9', soft: '#f5f3ff', line: '#c2b1f4' },
      { strong: '#15803d', soft: '#f0fdf4', line: '#9dd3a7' }
    ];
    const itemById = new Map();
    const expanded = new Set();
    const measureContext = document.createElement('canvas').getContext('2d');
    let selectedId = rootNode.id || 'knowledge-root';
    let visibleItems = [];
    let visibleLinks = [];
    let graphBounds = { left: 0, top: 0, right: 1200, bottom: 720 };
    let viewBox = { x: 0, y: 0, width: 1200, height: 720 };
    let generatedId = 0;
    let panState = null;

    function indexNode(node, depth, parent, path, branchIndex) {
      const id = node.id || `knowledge-node-${generatedId++}`;
      const item = {
        id,
        node,
        depth,
        parent,
        path: [...path, node.title],
        branchIndex,
        children: [],
        x: 0,
        y: 0,
        width: 0,
        height: 0,
        subtreeHeight: 0,
        lines: []
      };
      itemById.set(id, item);
      item.children = (node.children || []).map((child, index) =>
        indexNode(child, depth + 1, item, item.path,
          depth === 0 ? index : depth === 1 ? (branchIndex * 5 + index) % palette.length : branchIndex)
      );
      return item;
    }

    const root = indexNode(rootNode, 0, null, [], -1);
    expanded.add(root.id);

    function fontFor(item) {
      const size = item.depth === 0 ? 20 : item.depth === 1 ? 17 : item.depth === 2 ? 14 : 13;
      const weight = item.depth === 0 ? 700 : item.depth < 3 ? 600 : 400;
      return { size, weight, lineHeight: Math.ceil(size * 1.35) };
    }

    function textWidth(text, font) {
      measureContext.font = `${font.weight} ${font.size}px "Inter", "Segoe UI", "PingFang SC", "Microsoft YaHei", "Noto Sans SC", sans-serif`;
      return Math.ceil(measureContext.measureText(text).width);
    }

    function wrapTitle(title, item, availableWidth) {
      const font = fontFor(item);
      const lines = [];
      let line = '';
      Array.from(title || '').forEach(character => {
        const candidate = line + character;
        if (line && textWidth(candidate, font) > availableWidth) {
          lines.push(line);
          line = character;
        } else {
          line = candidate;
        }
      });
      if (line || !lines.length) lines.push(line || '未命名主题');
      return lines;
    }

    function prepare(item) {
      const font = fontFor(item);
      const maxTextWidth = item.depth === 0 ? 180 : item.depth === 1 ? 205 : 220;
      const toggleSpace = item.children.length ? 24 : 0;
      item.lines = wrapTitle(item.node.title, item, maxTextWidth - toggleSpace);
      const measuredWidth = Math.max(...item.lines.map(line => textWidth(line, font)));
      const paddingX = item.depth === 0 ? 16 : item.depth === 1 ? 12 : 10;
      const paddingY = item.depth === 0 ? 11 : item.depth === 1 ? 9 : 7;
      item.width = Math.max(item.depth === 0 ? 150 : 72, measuredWidth + paddingX * 2 + toggleSpace);
      item.height = font.lineHeight * item.lines.length + paddingY * 2;
      item.visibleChildren = expanded.has(item.id) ? item.children : [];
      item.visibleChildren.forEach(prepare);
      const gap = 12;
      const childrenHeight = item.visibleChildren.length
        ? item.visibleChildren.reduce((sum, child) => sum + child.subtreeHeight, 0) + gap * (item.visibleChildren.length - 1)
        : 0;
      item.subtreeHeight = Math.max(item.height, childrenHeight);
    }

    function place(item, top) {
      const columnWidth = 320;
      item.x = 44 + item.depth * columnWidth;
      item.y = top + item.subtreeHeight / 2;
      visibleItems.push(item);
      if (item.parent) visibleLinks.push({ from: item.parent, to: item });

      if (!item.visibleChildren.length) return;
      const gap = 12;
      const childrenHeight = item.visibleChildren.reduce((sum, child) => sum + child.subtreeHeight, 0)
        + gap * (item.visibleChildren.length - 1);
      let childTop = top + (item.subtreeHeight - childrenHeight) / 2;
      item.visibleChildren.forEach(child => {
        place(child, childTop);
        childTop += child.subtreeHeight + gap;
      });
    }

    function colorFor(item) {
      return palette[Math.max(0, item.branchIndex) % palette.length];
    }

    function roundedElbow(from, to) {
      const startX = from.x + from.width;
      const startY = from.y;
      const endX = to.x;
      const endY = to.y;
      const bendX = startX + Math.max(34, (endX - startX) * .42);
      const radius = Math.min(12, Math.abs(endY - startY) / 2);
      const direction = endY >= startY ? 1 : -1;
      if (Math.abs(endY - startY) < 1) return `M ${startX} ${startY} H ${endX}`;
      return `M ${startX} ${startY} H ${bendX - radius} Q ${bendX} ${startY} ${bendX} ${startY + direction * radius} V ${endY - direction * radius} Q ${bendX} ${endY} ${bendX + radius} ${endY} H ${endX}`;
    }

    function selectionRoute() {
      const route = new Set();
      let cursor = itemById.get(selectedId) || root;
      while (cursor) {
        route.add(cursor.id);
        cursor = cursor.parent;
      }
      return route;
    }

    function updateStatus() {
      const selected = itemById.get(selectedId) || root;
      radialStatus.textContent = `${selected.path.join(' / ')} · 当前显示 ${visibleItems.length}/${itemById.size} 个主题`;
    }

    function draw() {
      visibleItems = [];
      visibleLinks = [];
      prepare(root);
      place(root, 28);

      const route = selectionRoute();
      const edgeFragment = document.createDocumentFragment();
      visibleLinks.forEach(link => {
        const color = colorFor(link.to);
        const path = document.createElementNS(svgNS, 'path');
        path.setAttribute('d', roundedElbow(link.from, link.to));
        path.setAttribute('class', `radial-edge depth-${link.to.depth}${route.has(link.from.id) && route.has(link.to.id) ? ' is-selected' : ''}`);
        path.style.setProperty('--branch-line', color.line);
        path.style.setProperty('--branch-strong', color.strong);
        path.dataset.from = link.from.id;
        path.dataset.to = link.to.id;
        edgeFragment.append(path);
      });
      radialEdges.replaceChildren(edgeFragment);

      const nodeFragment = document.createDocumentFragment();
      visibleItems.forEach(item => {
        const color = colorFor(item);
        const font = fontFor(item);
        const group = document.createElementNS(svgNS, 'g');
        group.setAttribute('class', `radial-node depth-${item.depth}${route.has(item.id) ? ' is-selected' : ''}`);
        group.setAttribute('role', 'button');
        group.setAttribute('tabindex', '0');
        group.setAttribute('aria-label', item.path.join('，'));
        if (item.children.length) group.setAttribute('aria-expanded', String(expanded.has(item.id)));
        group.setAttribute('transform', `translate(${item.x} ${item.y - item.height / 2})`);
        group.style.setProperty('--branch-strong', color.strong);
        group.style.setProperty('--branch-soft', color.soft);
        group.style.setProperty('--branch-line', color.line);

        const tooltip = document.createElementNS(svgNS, 'title');
        tooltip.textContent = item.node.title;
        const backdrop = document.createElementNS(svgNS, 'rect');
        backdrop.setAttribute('class', 'radial-node-backdrop');
        backdrop.setAttribute('width', String(item.width));
        backdrop.setAttribute('height', String(item.height));
        backdrop.setAttribute('rx', item.depth === 0 ? '10' : item.depth === 1 ? '8' : '6');

        const label = document.createElementNS(svgNS, 'text');
        label.setAttribute('class', 'radial-node-label');
        label.setAttribute('text-anchor', item.depth === 0 ? 'middle' : 'start');
        const paddingX = item.depth === 0 ? item.width / 2 : item.depth === 1 ? 12 : 10;
        const contentHeight = font.lineHeight * item.lines.length;
        const firstLineY = (item.height - contentHeight) / 2 + font.lineHeight / 2;
        item.lines.forEach((line, index) => {
          const tspan = document.createElementNS(svgNS, 'tspan');
          tspan.setAttribute('x', String(paddingX));
          tspan.setAttribute('y', String(firstLineY + index * font.lineHeight));
          tspan.textContent = line;
          label.append(tspan);
        });

        group.append(tooltip, backdrop, label);
        if (item.children.length && item.depth > 0) {
          const toggle = document.createElementNS(svgNS, 'text');
          toggle.setAttribute('class', 'radial-node-toggle');
          toggle.setAttribute('x', String(item.width - 12));
          toggle.setAttribute('y', String(item.height / 2));
          toggle.textContent = expanded.has(item.id) ? '−' : '+';
          group.append(toggle);
        }

        const activate = () => {
          selectedId = item.id;
          if (item.children.length && item.id !== root.id) {
            if (expanded.has(item.id)) expanded.delete(item.id);
            else expanded.add(item.id);
          }
          draw();
          requestAnimationFrame(fit);
        };
        group.addEventListener('click', event => {
          event.stopPropagation();
          activate();
        });
        group.addEventListener('keydown', event => {
          if (event.key === 'Enter' || event.key === ' ') {
            event.preventDefault();
            activate();
          }
        });
        nodeFragment.append(group);
      });
      radialNodes.replaceChildren(nodeFragment);

      graphBounds = {
        left: Math.min(...visibleItems.map(item => item.x)) - 32,
        top: Math.min(...visibleItems.map(item => item.y - item.height / 2)) - 28,
        right: Math.max(...visibleItems.map(item => item.x + item.width)) + 42,
        bottom: Math.max(...visibleItems.map(item => item.y + item.height / 2)) + 28
      };
      updateStatus();
    }

    function setViewBox(next) {
      viewBox = next;
      radialMap.setAttribute('viewBox', `${next.x} ${next.y} ${next.width} ${next.height}`);
    }

    function fit() {
      const viewport = radialViewport.getBoundingClientRect();
      const aspect = viewport.width > 0 && viewport.height > 0 ? viewport.width / viewport.height : 16 / 9;
      const compact = viewport.width > 0 && viewport.width < 700;
      let width = Math.max(compact ? 620 : 900, graphBounds.right - graphBounds.left);
      let height = Math.max(compact ? 520 : 560, graphBounds.bottom - graphBounds.top);
      if (width / height > aspect) height = width / aspect;
      else width = height * aspect;
      const centerX = (graphBounds.left + graphBounds.right) / 2;
      const centerY = (graphBounds.top + graphBounds.bottom) / 2;
      setViewBox({ x: centerX - width / 2, y: centerY - height / 2, width, height });
    }

    function zoom(factor, anchorX = .5, anchorY = .5) {
      const minWidth = 260;
      const maxWidth = Math.max(12000, (graphBounds.right - graphBounds.left) * 4);
      const nextWidth = Math.max(minWidth, Math.min(maxWidth, viewBox.width * factor));
      const scale = nextWidth / viewBox.width;
      const nextHeight = viewBox.height * scale;
      const focusX = viewBox.x + viewBox.width * anchorX;
      const focusY = viewBox.y + viewBox.height * anchorY;
      setViewBox({
        x: focusX - nextWidth * anchorX,
        y: focusY - nextHeight * anchorY,
        width: nextWidth,
        height: nextHeight
      });
    }

    function collapseAll() {
      expanded.clear();
      expanded.add(root.id);
      selectedId = root.id;
      draw();
      requestAnimationFrame(fit);
    }

    function expandAll() {
      itemById.forEach(item => {
        if (item.children.length) expanded.add(item.id);
      });
      draw();
      requestAnimationFrame(fit);
    }

    radialViewport.addEventListener('wheel', event => {
      event.preventDefault();
      const bounds = radialViewport.getBoundingClientRect();
      zoom(event.deltaY > 0 ? 1.12 : .88,
        (event.clientX - bounds.left) / bounds.width,
        (event.clientY - bounds.top) / bounds.height);
    }, { passive: false });

    radialViewport.addEventListener('pointerdown', event => {
      if (event.target.closest?.('.radial-node')) return;
      radialViewport.setPointerCapture(event.pointerId);
      radialViewport.classList.add('is-panning');
      panState = { x: event.clientX, y: event.clientY, view: { ...viewBox } };
    });
    radialViewport.addEventListener('pointermove', event => {
      if (!panState || !radialViewport.hasPointerCapture(event.pointerId)) return;
      const bounds = radialViewport.getBoundingClientRect();
      const dx = (event.clientX - panState.x) * panState.view.width / bounds.width;
      const dy = (event.clientY - panState.y) * panState.view.height / bounds.height;
      setViewBox({ ...panState.view, x: panState.view.x - dx, y: panState.view.y - dy });
    });
    const stopPan = event => {
      if (radialViewport.hasPointerCapture(event.pointerId)) radialViewport.releasePointerCapture(event.pointerId);
      panState = null;
      radialViewport.classList.remove('is-panning');
    };
    radialViewport.addEventListener('pointerup', stopPan);
    radialViewport.addEventListener('pointercancel', stopPan);

    document.querySelector('#radial-zoom-out')?.addEventListener('click', () => zoom(1.18));
    document.querySelector('#radial-zoom-in')?.addEventListener('click', () => zoom(.84));
    document.querySelector('#radial-fit')?.addEventListener('click', fit);
    document.querySelector('#radial-collapse-all')?.addEventListener('click', collapseAll);
    document.querySelector('#radial-expand-all')?.addEventListener('click', expandAll);
    new ResizeObserver(() => {
      if (document.documentElement.dataset.mapView === 'radial') fit();
    }).observe(radialViewport);

    draw();
    requestAnimationFrame(fit);
    return { fit, collapseAll, expandAll, total: itemById.size };
  }

  function setAll(open) {
    tree.querySelectorAll('.mind-branch > .mind-children').forEach(list => { list.hidden = !open; });
    tree.querySelectorAll('.mind-toggle').forEach(button => {
      button.textContent = open ? '−' : '+';
      button.setAttribute('aria-expanded', String(open));
    });
  }

  document.querySelector('#expand-all')?.addEventListener('click', () => setAll(true));
  document.querySelector('#collapse-all')?.addEventListener('click', () => setAll(false));
  document.querySelectorAll('[data-tree-size]').forEach(button => button.addEventListener('click', () => {
    document.querySelectorAll('[data-tree-size]').forEach(item => item.setAttribute('aria-pressed', 'false'));
    button.setAttribute('aria-pressed', 'true');
    tree.style.setProperty('--tree-size', button.dataset.treeSize);
  }));

  fetch(source)
    .then(response => {
      if (!response.ok) throw new Error(String(response.status));
      return response.json();
    })
    .then(data => {
      const list = document.createElement('ul');
      list.className = 'mind-children';
      data.children.forEach(node => list.append(renderNode(node, [], 0)));
      tree.replaceChildren(list);
      tree.querySelector('.mind-node')?.click();
      radialController = renderRadial(data);
    })
    .catch(() => { tree.textContent = '知识图谱暂时无法加载，请刷新重试。'; });
})();
