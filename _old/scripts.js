// Конфигурация
const API_URL = 'http://localhost:3001/api';

// Глобальные данные
let heroes = [];
let relations = [];
let events = [];
let objects = [];

// Цвета из CSS-переменных (дублируем для JS)
const colors = {
    hero: '#ffaa00',
    ai: '#66ccff',
    object: '#ff66aa',
    event: '#88cc88',
    objectLink: '#ffaa66'
};

// Загрузка данных
async function loadData() {
    try {
        const [heroesRes, relationsRes, eventsRes, objectsRes] = await Promise.all([
            fetch(`${API_URL}/heroes`),
            fetch(`${API_URL}/relations`),
            fetch(`${API_URL}/events`),
            fetch(`${API_URL}/objects`)
        ]);
        
        heroes = await heroesRes.json();
        relations = await relationsRes.json();
        events = await eventsRes.json();
        objects = await objectsRes.json();
        
        // Обновляем статистику
        document.getElementById('stat-heroes').textContent = heroes.length;
        document.getElementById('stat-links').textContent = relations.length;
        document.getElementById('stat-events').textContent = events.length;
        document.getElementById('stat-objects').textContent = objects.length;
        
        // Строим граф
        buildGraph();
    } catch (error) {
        console.error('Ошибка загрузки данных:', error);
        alert('Не удалось загрузить данные. Убедись, что сервер запущен (node server.js)');
    }
}

// Построение графа
function buildGraph() {
    // Получаем фильтры
    const roleFilter = document.getElementById('filter-role').value;
    const novellaFilter = document.getElementById('filter-novella').value;
    const yearFilter = parseInt(document.getElementById('filter-year').value);
    
    // Фильтруем связи по году
    let filteredRelations = relations.filter(r => 
        !r.relation_year || r.relation_year >= yearFilter
    );
    
    // Фильтруем по новелле
    if (novellaFilter !== 'all') {
        filteredRelations = filteredRelations.filter(r => 
            r.novella && r.novella.includes(novellaFilter)
        );
    }
    
    // Собираем ID героев, которые участвуют в отфильтрованных связях
    const activeHeroIds = new Set();
    filteredRelations.forEach(r => {
        activeHeroIds.add(r.subject1_id);
        activeHeroIds.add(r.subject2_id);
    });
    
    // Фильтруем героев
    let filteredHeroes = heroes.filter(h => activeHeroIds.has(h.id));
    
    // Применяем фильтр по роли
    if (roleFilter !== 'all') {
        filteredHeroes = filteredHeroes.filter(h => h.role === roleFilter);
    }
    
    // Создаем узлы (nodes) для графа
    const nodes = [];
    const nodeMap = new Map();
    
    // Добавляем героев
    filteredHeroes.forEach(h => {
        const isAI = h.role === 'ИИ';
        const node = {
            id: h.id,
            name: h.name,
            type: 'hero',
            group: isAI ? 'ai' : 'hero',
            role: h.role
        };
        nodes.push(node);
        nodeMap.set(h.id, node);
    });
    
    // Добавляем объекты как узлы (если они участвуют в связях)
    objects.forEach(obj => {
        // Проверяем, есть ли связи через этот объект
        const hasObjectLinks = filteredRelations.some(r => r.mediator_id === obj.id);
        if (hasObjectLinks && !nodeMap.has(obj.id)) {
            const node = {
                id: obj.id,
                name: obj.name,
                type: 'object',
                group: 'object',
                role: 'Объект'
            };
            nodes.push(node);
            nodeMap.set(obj.id, node);
        }
    });
    
    // Создаем связи (links)
    const links = [];
    filteredRelations.forEach(r => {
        if (nodeMap.has(r.subject1_id) && nodeMap.has(r.subject2_id)) {
            // Определяем, является ли связь через объект
            const isObjectLink = r.mediator_id && objects.some(obj => obj.id === r.mediator_id);
            
            links.push({
                source: r.subject1_id,
                target: r.subject2_id,
                type: r.relation_type,
                reason: r.reason,
                novella: r.novella,
                year: r.relation_year,
                isObjectLink: isObjectLink,
                mediatorId: r.mediator_id
            });
        }
    });
    
    // Если нет данных
    if (nodes.length === 0) {
        document.getElementById('graph').innerHTML = '<div style="color:white; text-align:center; margin-top:50px;">Нет данных для отображения</div>';
        return;
    }
    
    // Очищаем и строим граф
    renderGraph(nodes, links);
}

// Рендеринг с D3.js
function renderGraph(nodes, links) {
    const container = document.getElementById('graph');
    container.innerHTML = '';
    
    const width = container.clientWidth;
    const height = container.clientHeight;
    
    // Создаем SVG
    const svg = d3.select("#graph")
        .append("svg")
        .attr("width", width)
        .attr("height", height)
        .style("background", "#111");
    
    // Добавляем группу для зума
    const g = svg.append("g");
    
    // Настройки сил
    const simulation = d3.forceSimulation(nodes)
        .force("link", d3.forceLink(links).id(d => d.id).distance(150))
        .force("charge", d3.forceManyBody().strength(-400))
        .force("center", d3.forceCenter(width / 2, height / 2))
        .force("collide", d3.forceCollide(50));
    
    // Рисуем связи
    const link = g.append("g")
        .selectAll("line")
        .data(links)
        .enter()
        .append("line")
        .attr("stroke", d => d.isObjectLink ? colors.objectLink : "#666")
        .attr("stroke-width", d => d.isObjectLink ? 2 : 1.5)
        .attr("stroke-opacity", 0.7)
        .attr("stroke-dasharray", d => {
            if (d.isObjectLink) return "10,5";
            if (d.type === 'Событие') return "5,5";
            return "none";
        });
    
    // Добавляем маленькие кружки на линиях связей через объекты
    const linkMarkers = g.append("g")
        .selectAll("circle")
        .data(links.filter(l => l.isObjectLink))
        .enter()
        .append("circle")
        .attr("r", 4)
        .attr("fill", colors.objectLink)
        .attr("stroke", "#fff")
        .attr("stroke-width", 1);
    
    // Рисуем узлы
    const node = g.append("g")
        .selectAll("circle")
        .data(nodes)
        .enter()
        .append("circle")
        .attr("r", d => {
            if (d.group === 'ai') return 12;
            if (d.type === 'object') return 8;
            return 10;
        })
        .attr("fill", d => {
            if (d.type === 'object') return colors.object;
            if (d.group === 'ai') return colors.ai;
            return colors.hero;
        })
        .attr("stroke", "#fff")
        .attr("stroke-width", 1.5)
        .style("cursor", "pointer")
        .on("mouseover", function(event, d) {
            d3.select(this).attr("stroke", colors.hero).attr("stroke-width", 3);
            showTooltip(event, d);
        })
        .on("mouseout", function() {
            d3.select(this).attr("stroke", "#fff").attr("stroke-width", 1.5);
            hideTooltip();
        })
        .call(drag(simulation));
    
    // Подписи узлов
    const label = g.append("g")
        .selectAll("text")
        .data(nodes)
        .enter()
        .append("text")
        .text(d => d.name.length > 20 ? d.name.slice(0, 18) + '...' : d.name)
        .attr("font-size", d => d.type === 'object' ? "9px" : "10px")
        .attr("fill", "#fff")
        .attr("text-anchor", "middle")
        .attr("dy", d => {
            if (d.type === 'object') return -12;
            return -15;
        })
        .style("pointer-events", "none")
        .style("text-shadow", "1px 1px 2px #000");
    
    // Функция обновления позиций для маркеров связей
    function updateLinkMarkers() {
        linkMarkers.each(function(d) {
            const sourceNode = nodes.find(n => n.id === d.source.id || n.id === d.source);
            const targetNode = nodes.find(n => n.id === d.target.id || n.id === d.target);
            
            if (sourceNode && targetNode) {
                const x = (sourceNode.x + targetNode.x) / 2;
                const y = (sourceNode.y + targetNode.y) / 2;
                
                d3.select(this)
                    .attr("cx", x)
                    .attr("cy", y);
            }
        });
    }
    
    // Обновление позиций
    simulation.on("tick", () => {
        link
            .attr("x1", d => d.source.x)
            .attr("y1", d => d.source.y)
            .attr("x2", d => d.target.x)
            .attr("y2", d => d.target.y);
        
        node
            .attr("cx", d => d.x)
            .attr("cy", d => d.y);
        
        label
            .attr("x", d => d.x)
            .attr("y", d => d.y);
        
        updateLinkMarkers();
    });
    
    // Зум
    const zoom = d3.zoom()
        .scaleExtent([0.1, 4])
        .on("zoom", (event) => {
            g.attr("transform", event.transform);
        });
    
    svg.call(zoom);
}

// Перетаскивание узлов
function drag(simulation) {
    return d3.drag()
        .on("start", (event, d) => {
            if (!event.active) simulation.alphaTarget(0.3).restart();
            d.fx = d.x;
            d.fy = d.y;
        })
        .on("drag", (event, d) => {
            d.fx = event.x;
            d.fy = event.y;
        })
        .on("end", (event, d) => {
            if (!event.active) simulation.alphaTarget(0);
            d.fx = null;
            d.fy = null;
        });
}

// Показ подсказки
function showTooltip(event, d) {
    const tooltip = document.getElementById('tooltip');
    
    let html = `<div class="tooltip-title">${d.name}</div>`;
    html += `<div class="tooltip-row"><span class="tooltip-label">Тип:</span><span class="tooltip-value">${d.role || d.type || '—'}</span></div>`;
    
    // Для объектов добавляем дополнительную информацию
    if (d.type === 'object') {
        const objData = objects.find(o => o.id === d.id);
        if (objData) {
            html += `<div class="tooltip-row"><span class="tooltip-label">Судьба:</span><span class="tooltip-value">${objData.fate || '—'}</span></div>`;
        }
    }
    
    // Находим связи для этого узла
    const nodeLinks = relations.filter(r => 
        r.subject1_id === d.id || r.subject2_id === d.id
    );
    
    if (nodeLinks.length > 0) {
        html += `<div style="margin-top:10px;"><b>Связи:</b></div>`;
        nodeLinks.slice(0, 5).forEach(r => {
            const otherId = r.subject1_id === d.id ? r.subject2_id : r.subject1_id;
            const other = heroes.find(h => h.id === otherId);
            if (other) {
                const isObjectLink = r.mediator_id && objects.some(obj => obj.id === r.mediator_id);
                const linkSymbol = isObjectLink ? '⭕' : '•';
                html += `<div style="font-size:12px; margin-top:5px;">${linkSymbol} ${other.name} (${r.relation_type})</div>`;
            }
        });
        if (nodeLinks.length > 5) {
            html += `<div style="font-size:11px; color:#aaa;">...и ещё ${nodeLinks.length - 5}</div>`;
        }
    }
    
    tooltip.innerHTML = html;
    tooltip.style.display = 'block';
    tooltip.style.left = (event.pageX + 20) + 'px';
    tooltip.style.top = (event.pageY - 20) + 'px';
}

function hideTooltip() {
    document.getElementById('tooltip').style.display = 'none';
}

// Инициализация слушателей событий
document.addEventListener('DOMContentLoaded', () => {
    // Обновление значения года
    document.getElementById('filter-year').addEventListener('input', function() {
        document.getElementById('year-value').textContent = this.value;
    });
    
    // Кнопки
    document.getElementById('btn-apply').addEventListener('click', buildGraph);
    document.getElementById('btn-reset').addEventListener('click', function() {
        document.getElementById('filter-role').value = 'all';
        document.getElementById('filter-novella').value = 'all';
        document.getElementById('filter-year').value = '2015';
        document.getElementById('year-value').textContent = '2015';
        buildGraph();
    });
    
    // Обработка ресайза
    window.addEventListener('resize', () => {
        buildGraph();
    });
    
    // Загружаем данные
    loadData();
});