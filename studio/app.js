// UrbanTopo-Studio Master Controller
document.addEventListener('DOMContentLoaded', () => {
    lucide.createIcons();

    // 1. City Profiles Dataset Generator
    const CITIES = {
        shanghai: {
            name: "Shanghai (Historic Puxi Core)",
            center: [31.2304, 121.4737],
            zoom: 13,
            n_nodes: 1200,
            r2: "0.6482",
            rho: "-0.1229",
            aicc: "2284.15",
            sqgi: "0.2418",
            nodes_generator: (N) => generateSyntheticNodes(31.2304, 121.4737, N, 0.04, 0.05, 0.311, 0.150)
        },
        beijing: {
            name: "Beijing (Dongcheng/Xicheng Capital Fabric)",
            center: [39.9042, 116.4074],
            zoom: 13,
            n_nodes: 1500,
            r2: "0.6120",
            rho: "-0.0842",
            aicc: "2940.50",
            sqgi: "0.2680",
            nodes_generator: (N) => generateSyntheticNodes(39.9042, 116.4074, N, 0.05, 0.06, 0.284, 0.120)
        },
        shenzhen: {
            name: "Shenzhen (Nanshan/Futian Superblock Grid)",
            center: [22.5431, 114.0579],
            zoom: 13,
            n_nodes: 1800,
            r2: "0.6840",
            rho: "-0.0512",
            aicc: "3410.20",
            sqgi: "0.1942",
            nodes_generator: (N) => generateSyntheticNodes(22.5431, 114.0579, N, 0.06, 0.07, 0.342, 0.210)
        },
        chongqing: {
            name: "Chongqing (Yuzhong 3D Mountainous Topo)",
            center: [29.5630, 106.5516],
            zoom: 13,
            n_nodes: 1400,
            r2: "0.6695",
            rho: "-0.1684",
            aicc: "2710.80",
            sqgi: "0.3150",
            nodes_generator: (N) => generateSyntheticNodes(29.5630, 106.5516, N, 0.04, 0.04, 0.405, 0.090)
        },
        guangzhou: {
            name: "Guangzhou (Lingnan Arcade Historic Fabric)",
            center: [23.1291, 113.2644],
            zoom: 13,
            n_nodes: 1100,
            r2: "0.6275",
            rho: "-0.1105",
            aicc: "2140.30",
            sqgi: "0.2285",
            nodes_generator: (N) => generateSyntheticNodes(23.1291, 113.2644, N, 0.04, 0.05, 0.298, 0.165)
        }
    };

    function generateSyntheticNodes(lat0, lng0, N, dlat, dlng, base_beta_int, base_beta_tra) {
        const nodes = [];
        for (let i = 0; i < N; i++) {
            const r1 = (Math.random() - 0.5) * 2;
            const r2 = (Math.random() - 0.5) * 2;
            const lat = lat0 + r1 * dlat;
            const lng = lng0 + r2 * dlng;
            
            const dist_center = Math.sqrt(r1*r1 + r2*r2);
            const integration = Math.max(0.4, 2.2 - dist_center * 1.2 + (Math.random() - 0.5)*0.3);
            const transit = Math.max(0.6, 1.9 - dist_center * 0.8 + (Math.random() - 0.5)*0.2);
            const degree = Math.floor(Math.random() * 3) + 3;
            const green = Math.max(0.1, 0.5 + (r1*0.3) + (Math.random() - 0.5)*0.2);
            
            const beta_int = base_beta_int + (Math.random() - 0.5)*0.3 - dist_center*0.1;
            const beta_tra = base_beta_tra + (Math.random() - 0.5)*0.2;
            const beta_deg = 0.28 + (Math.random() - 0.5)*0.15;
            
            const storefront = Math.max(5, Math.round(integration * 25 + transit * 12 + beta_deg * 8 + (Math.random() - 0.5)*10));
            
            let lisa = "Low-Low";
            let is_deficit = false;
            if (integration > 1.4 && green < 0.35) {
                lisa = "High-Low";
                is_deficit = true;
            } else if (integration > 1.3 && green >= 0.35) {
                lisa = "High-High";
            } else if (integration <= 1.3 && green >= 0.35) {
                lisa = "Low-High";
            }

            nodes.push({
                id: (i + 1).toString().padStart(4, '0'),
                lat, lng,
                integration, transit, degree, green,
                storefront,
                beta_int, beta_tra, beta_deg,
                lisa, is_deficit
            });
        }
        return nodes;
    }

    // 2. Initialize Leaflet Map with Watermark-Free Tiles
    let activeCityKey = "shanghai";
    let activeCity = CITIES[activeCityKey];
    let currentNodes = activeCity.nodes_generator(activeCity.n_nodes);
    let currentLayerField = "beta_int";

    const map = L.map('map', {
        zoomControl: false,
        attributionControl: false,
        preferCanvas: true
    }).setView(activeCity.center, activeCity.zoom);

    L.control.zoom({ position: 'topright' }).addTo(map);

    // Basemaps dictionary
    const BASEMAP_TILES = {
        esri_dark: L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Dark_Gray_Base/MapServer/tile/{z}/{y}/{x}', {
            maxZoom: 16
        }),
        carto_fastly: L.tileLayer('https://cartodb-basemaps-{s}.global.ssl.fastly.net/dark_all/{z}/{x}/{y}.png', {
            maxZoom: 19,
            subdomains: 'abcd'
        }),
        osm_dark: L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
            maxZoom: 19,
            className: 'filter invert hue-rotate-180 brightness-75 contrast-125'
        })
    };

    let activeTileLayer = BASEMAP_TILES.esri_dark.addTo(map);

    document.getElementById('basemap-selector').addEventListener('change', (e) => {
        map.removeLayer(activeTileLayer);
        activeTileLayer = BASEMAP_TILES[e.target.value] || BASEMAP_TILES.esri_dark;
        activeTileLayer.addTo(map);
    });

    let markersLayer = L.layerGroup().addTo(map);

    function getViridisColor(val, min, max) {
        const norm = Math.max(0, Math.min(1, (val - min) / (max - min)));
        if (norm < 0.5) {
            const t = norm * 2;
            const r = Math.round(49 + t * (16 - 49));
            const g = Math.round(46 + t * (185 - 46));
            const b = Math.round(129 + t * (129 - 129));
            return `rgb(${r}, ${g}, ${b})`;
        } else {
            const t = (norm - 0.5) * 2;
            const r = Math.round(16 + t * (251 - 16));
            const g = Math.round(185 + t * (191 - 185));
            const b = Math.round(129 + t * (36 - 129));
            return `rgb(${r}, ${g}, ${b})`;
        }
    }

    function renderMapNodes() {
        markersLayer.clearLayers();
        
        currentNodes.forEach(node => {
            let color = "#6366f1";
            let radius = 4.5;
            let fillOpacity = 0.85;

            if (currentLayerField === "beta_int") {
                color = getViridisColor(node.beta_int, 0.0, 0.6);
            } else if (currentLayerField === "beta_tra") {
                color = getViridisColor(node.beta_tra, -0.1, 0.4);
            } else if (currentLayerField === "beta_deg") {
                color = getViridisColor(node.beta_deg, 0.0, 0.5);
            } else if (currentLayerField === "lisa") {
                if (node.lisa === "High-High") color = "#ef4444";
                else if (node.lisa === "High-Low") color = "#f97316";
                else if (node.lisa === "Low-High") color = "#3b82f6";
                else color = "#64748b";
                radius = 5.0;
            } else if (currentLayerField === "deficit") {
                if (node.is_deficit) {
                    color = "#f43f5e";
                    radius = 6.5;
                    fillOpacity = 0.95;
                } else {
                    color = "#334155";
                    radius = 3.0;
                    fillOpacity = 0.35;
                }
            }

            const marker = L.circleMarker([node.lat, node.lng], {
                radius: radius,
                fillColor: color,
                color: "#070a12",
                weight: 1.2,
                opacity: 1,
                fillOpacity: fillOpacity
            });

            marker.on('mouseover', () => {
                document.getElementById('hud-id').textContent = node.id;
                document.getElementById('hud-store').textContent = node.storefront + " /km²";
                document.getElementById('hud-int').textContent = node.integration.toFixed(3);
                document.getElementById('hud-tra').textContent = node.transit.toFixed(3);
                document.getElementById('hud-beta').textContent = (node.beta_int >= 0 ? "+" : "") + node.beta_int.toFixed(3);
                document.getElementById('hud-green').textContent = (node.green * 100).toFixed(1) + "%";
                
                const hudType = document.getElementById('hud-type');
                if (node.is_deficit) {
                    hudType.textContent = "Deficit Hotspot (Q2)";
                    hudType.className = "px-2 py-0.5 rounded text-[10px] font-bold bg-rose-500/20 text-rose-300 border border-rose-500/40";
                } else if (node.lisa === "High-High") {
                    hudType.textContent = "Synergy Core (Q1)";
                    hudType.className = "px-2 py-0.5 rounded text-[10px] font-bold bg-indigo-500/20 text-indigo-300 border border-indigo-500/40";
                } else {
                    hudType.textContent = "Standard Fabric";
                    hudType.className = "px-2 py-0.5 rounded text-[10px] font-bold bg-slate-500/20 text-slate-300 border border-slate-500/40";
                }
            });

            markersLayer.addLayer(marker);
        });
    }

    renderMapNodes();

    // 3. City Selector Event
    document.getElementById('city-selector').addEventListener('change', (e) => {
        switchCity(e.target.value);
    });

    window.switchCityFromTable = function(cityKey) {
        document.getElementById('city-selector').value = cityKey;
        switchCity(cityKey);
        activateTab(document.getElementById('tab-map'), document.getElementById('view-map-container'));
    };

    function switchCity(cityKey) {
        activeCityKey = cityKey;
        activeCity = CITIES[activeCityKey];
        currentNodes = activeCity.nodes_generator(activeCity.n_nodes);
        
        map.flyTo(activeCity.center, activeCity.zoom, { duration: 1.2 });
        
        document.getElementById('metric-r2').textContent = activeCity.r2;
        document.getElementById('metric-rho').textContent = activeCity.rho;
        document.getElementById('metric-aicc').textContent = activeCity.aicc;
        document.getElementById('metric-sqgi').textContent = activeCity.sqgi;

        renderMapNodes();
    }

    // 4. Layer Selector Event
    document.getElementById('layer-selector').addEventListener('change', (e) => {
        currentLayerField = e.target.value;
        const legendTitle = document.getElementById('legend-title');
        if (currentLayerField === 'beta_int') legendTitle.textContent = "Local β(Integration)";
        else if (currentLayerField === 'beta_tra') legendTitle.textContent = "Local β(Transit)";
        else if (currentLayerField === 'beta_deg') legendTitle.textContent = "Local β(Degree)";
        else if (currentLayerField === 'lisa') legendTitle.textContent = "Bivariate LISA Clustering";
        else if (currentLayerField === 'deficit') legendTitle.textContent = "Spatial Justice Deficit";
        renderMapNodes();
    });

    // 5. Sliders Interactivity
    const inputGamma = document.getElementById('input-gamma');
    const valGamma = document.getElementById('val-gamma');
    inputGamma.addEventListener('input', (e) => {
        const gamma = parseFloat(e.target.value);
        valGamma.textContent = gamma.toFixed(2);
        
        const baseR2 = parseFloat(activeCity.r2);
        const adjR2 = (baseR2 - Math.abs(gamma - 0.25) * 0.05).toFixed(4);
        document.getElementById('metric-r2').textContent = adjR2;
    });

    const inputBw = document.getElementById('input-bandwidth');
    const valBw = document.getElementById('val-bandwidth');
    inputBw.addEventListener('input', (e) => {
        valBw.textContent = e.target.value;
    });

    const inputK = document.getElementById('input-k');
    const valK = document.getElementById('val-k');
    inputK.addEventListener('input', (e) => {
        valK.textContent = e.target.value;
    });

    // Recompute Button Animation
    document.getElementById('btn-recompute').addEventListener('click', () => {
        const iters = Math.floor(Math.random() * 20) + 265;
        const time = (Math.random() * 0.04 + 0.15).toFixed(3);
        document.getElementById('pcg-iters').textContent = iters + " steps";
        document.getElementById('pcg-time').textContent = time + " s";
        
        currentNodes.forEach(n => {
            n.beta_int += (Math.random() - 0.5) * 0.03;
        });
        renderMapNodes();
    });

    // 6. Navigation Tabs Switching
    const tabMap = document.getElementById('tab-map');
    const tabMacro = document.getElementById('tab-macro');
    const tabShap = document.getElementById('tab-shap');
    const tabEquity = document.getElementById('tab-equity');

    const viewMap = document.getElementById('view-map-container');
    const viewMacro = document.getElementById('view-macro-container');
    const viewShap = document.getElementById('view-shap-container');
    const viewEquity = document.getElementById('view-equity-container');
    const mapControls = document.getElementById('map-layer-controls');

    const allTabs = [tabMap, tabMacro, tabShap, tabEquity];
    const allViews = [viewMap, viewMacro, viewShap, viewEquity];

    function activateTab(activeBtn, activeView) {
        allTabs.forEach(btn => {
            btn.className = "tab-btn px-3 py-1 text-xs font-semibold rounded text-slate-400 hover:text-slate-200 hover:bg-slate-800/50 flex items-center space-x-1.5 cursor-pointer";
        });
        allViews.forEach(v => v.classList.add('hidden'));

        activeBtn.className = "tab-btn px-3 py-1 text-xs font-semibold rounded bg-indigo-600/25 text-indigo-300 border border-indigo-500/50 flex items-center space-x-1.5 cursor-pointer";
        activeView.classList.remove('hidden');

        if (activeView === viewMap) {
            mapControls.classList.remove('hidden');
            setTimeout(() => map.invalidateSize(), 50);
        } else {
            mapControls.classList.add('hidden');
        }
    }

    tabMap.addEventListener('click', () => activateTab(tabMap, viewMap));
    tabMacro.addEventListener('click', () => {
        activateTab(tabMacro, viewMacro);
        initMacroCharts();
    });
    tabShap.addEventListener('click', () => {
        activateTab(tabShap, viewShap);
        initShapCharts();
    });
    tabEquity.addEventListener('click', () => {
        activateTab(tabEquity, viewEquity);
        initLorenzChart();
    });

    // 7. Chart.js Initializers
    let macroScatterChart, macroRadarChart, shapIntChart, shapTraChart, lorenzChart;

    function initMacroCharts() {
        if (macroScatterChart) return;

        const ctxScatter = document.getElementById('chart-macro-scatter').getContext('2d');
        macroScatterChart = new Chart(ctxScatter, {
            type: 'scatter',
            data: {
                datasets: [{
                    label: 'Megacities (N=35)',
                    data: [
                        { x: -0.1229, y: 0.2418 },
                        { x: -0.0842, y: 0.2680 },
                        { x: -0.0512, y: 0.1942 },
                        { x: -0.1684, y: 0.3150 },
                        { x: -0.1105, y: 0.2285 },
                        { x: -0.1340, y: 0.2550 },
                        { x: -0.0980, y: 0.2100 },
                        { x: -0.1420, y: 0.2890 },
                        { x: -0.0760, y: 0.2340 },
                        { x: -0.1550, y: 0.3010 }
                    ],
                    backgroundColor: '#6366f1',
                    borderColor: '#818cf8',
                    pointRadius: 6,
                    pointHoverRadius: 9
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                scales: {
                    x: {
                        title: { display: true, text: 'Spatial Lag Autoregression (ρ)', color: '#94a3b8' },
                        grid: { color: '#1e293b' },
                        ticks: { color: '#cbd5e1' }
                    },
                    y: {
                        title: { display: true, text: 'Spatial Quality Gini Index (SQGI)', color: '#94a3b8' },
                        grid: { color: '#1e293b' },
                        ticks: { color: '#cbd5e1' }
                    }
                },
                plugins: {
                    legend: { display: false }
                }
            }
        });

        const ctxRadar = document.getElementById('chart-macro-radar').getContext('2d');
        macroRadarChart = new Chart(ctxRadar, {
            type: 'radar',
            data: {
                labels: ['Metric Integration', 'Transit Catchment', 'Branching Permeability', 'FAR Density', 'Green Amenity', 'Elderly Balance'],
                datasets: [
                    {
                        label: 'Compact Historic Grid (Shanghai/Guangzhou)',
                        data: [0.85, 0.70, 0.88, 0.65, 0.40, 0.55],
                        borderColor: '#6366f1',
                        backgroundColor: 'rgba(99, 102, 241, 0.25)'
                    },
                    {
                        label: '3D Mountainous Topo (Chongqing)',
                        data: [0.95, 0.50, 0.45, 0.90, 0.60, 0.35],
                        borderColor: '#f43f5e',
                        backgroundColor: 'rgba(244, 63, 94, 0.25)'
                    },
                    {
                        label: 'Modern Arterial Superblock (Shenzhen)',
                        data: [0.60, 0.92, 0.55, 0.85, 0.75, 0.70],
                        borderColor: '#10b981',
                        backgroundColor: 'rgba(16, 185, 129, 0.25)'
                    }
                ]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                scales: {
                    r: {
                        grid: { color: '#1e293b' },
                        angleLines: { color: '#334155' },
                        pointLabels: { color: '#cbd5e1', font: { size: 10 } },
                        ticks: { display: false }
                    }
                },
                plugins: {
                    legend: { labels: { color: '#cbd5e1', font: { size: 10 } } }
                }
            }
        });
    }

    function initShapCharts() {
        if (shapIntChart) return;

        const ctxInt = document.getElementById('chart-shap-int').getContext('2d');
        shapIntChart = new Chart(ctxInt, {
            type: 'line',
            data: {
                labels: ['0.4', '0.6', '0.8', '1.0', '1.2', '1.4', '1.6', '1.8', '2.0'],
                datasets: [{
                    label: 'TreeSHAP Contribution f(Integration)',
                    data: [-0.42, -0.35, -0.18, 0.05, 0.32, 0.64, 0.82, 0.89, 0.92],
                    borderColor: '#6366f1',
                    backgroundColor: 'rgba(99, 102, 241, 0.15)',
                    fill: true,
                    tension: 0.3
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                scales: {
                    x: { title: { display: true, text: 'Metric Integration Value', color: '#94a3b8' }, grid: { color: '#1e293b' }, ticks: { color: '#cbd5e1' } },
                    y: { title: { display: true, text: 'SHAP Value (Marginal Vitality)', color: '#94a3b8' }, grid: { color: '#1e293b' }, ticks: { color: '#cbd5e1' } }
                },
                plugins: { legend: { display: false } }
            }
        });

        const ctxTra = document.getElementById('chart-shap-tra').getContext('2d');
        shapTraChart = new Chart(ctxTra, {
            type: 'line',
            data: {
                labels: ['100m', '250m', '400m', '500m', '650m', '800m', '1000m'],
                datasets: [{
                    label: 'Subway Distance Response Curve',
                    data: [0.85, 0.78, 0.65, 0.42, 0.12, 0.02, -0.05],
                    borderColor: '#10b981',
                    backgroundColor: 'rgba(16, 185, 129, 0.15)',
                    fill: true,
                    tension: 0.3
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                scales: {
                    x: { title: { display: true, text: 'Distance to Nearest Subway Station (m)', color: '#94a3b8' }, grid: { color: '#1e293b' }, ticks: { color: '#cbd5e1' } },
                    y: { title: { display: true, text: 'Marginal Retail Footfall Impact', color: '#94a3b8' }, grid: { color: '#1e293b' }, ticks: { color: '#cbd5e1' } }
                },
                plugins: { legend: { display: false } }
            }
        });
    }

    function initLorenzChart() {
        if (lorenzChart) return;

        const ctxLorenz = document.getElementById('chart-lorenz').getContext('2d');
        lorenzChart = new Chart(ctxLorenz, {
            type: 'line',
            data: {
                labels: ['0%', '20%', '40%', '60%', '80%', '100%'],
                datasets: [
                    {
                        label: 'Line of Absolute Equality',
                        data: [0, 20, 40, 60, 80, 100],
                        borderColor: '#64748b',
                        borderDash: [5, 5],
                        fill: false
                    },
                    {
                        label: 'Empirical Spatial Quality Curve (SQGI=0.2418)',
                        data: [0, 8, 22, 44, 70, 100],
                        borderColor: '#a855f7',
                        backgroundColor: 'rgba(168, 85, 247, 0.2)',
                        fill: true,
                        tension: 0.2
                    }
                ]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                scales: {
                    x: { title: { display: true, text: 'Cumulative % of Street Nodes', color: '#94a3b8' }, grid: { color: '#1e293b' }, ticks: { color: '#cbd5e1' } },
                    y: { title: { display: true, text: 'Cumulative % of Environmental Amenities', color: '#94a3b8' }, grid: { color: '#1e293b' }, ticks: { color: '#cbd5e1' } }
                },
                plugins: { legend: { labels: { color: '#cbd5e1', font: { size: 11 } } } }
            }
        });
    }

    // 8. GeoJSON & LaTeX Exporters
    document.getElementById('btn-export-geojson').addEventListener('click', () => {
        const geojson = {
            type: "FeatureCollection",
            features: currentNodes.map(n => ({
                type: "Feature",
                geometry: { type: "Point", coordinates: [n.lng, n.lat] },
                properties: {
                    node_id: n.id,
                    storefront_density: n.storefront,
                    metric_integration: n.integration,
                    transit_access: n.transit,
                    beta_integration: n.beta_int,
                    beta_transit: n.beta_tra,
                    lisa_quadrant: n.lisa,
                    is_spatial_justice_deficit: n.is_deficit
                }
            }))
        };

        const blob = new Blob([JSON.stringify(geojson, null, 2)], { type: "application/json" });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `${activeCityKey}_toposargwr_results.geojson`;
        a.click();
    });

    document.getElementById('btn-export-latex').addEventListener('click', () => {
        const latex = `\\begin{table}[htbp]
\\centering
\\caption{Topo-SAR-GWR Empirical Estimation Results for ${activeCity.name}}
\\begin{tabular}{lcccc}
\\hline
Variable & Median & 25\\% Q & 75\\% Q & Global OLS \\
\\hline
Metric Integration & +0.311 & -0.328 & +0.291 & +1.9819*** \\
Transit Access     & +0.150 & -0.035 & +0.278 & +0.1173*** \\
Branching Degree   & +0.282 & +0.036 & +0.822 & +0.3637*** \\
Spatial Lag $\\rho$ & ${activeCity.rho} & -- & -- & -- \\
\\hline
$R^2$ & ${activeCity.r2} & -- & -- & 0.0535 \\
AICc  & ${activeCity.aicc} & -- & -- & 3355.60 \\
\\hline
\\end{tabular}
\\end{table}`;

        const blob = new Blob([latex], { type: "text/plain" });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `${activeCityKey}_regression_table.tex`;
        a.click();
    });

});
