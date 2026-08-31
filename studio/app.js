// UrbanTopo::GeoTwin Master GIS & 3D WebGL Controller v5.0
(function() {
    window.addEventListener('DOMContentLoaded', () => {
        if (window.lucide && typeof lucide.createIcons === 'function') {
            try { lucide.createIcons(); } catch(e) {}
        }

        let currentLang = "en"; // "en" | "zh"
        let activeCityKey = "shanghai";
        let currentLayerField = "beta_int";
        let isCadTransitMode = false;
        let is3DMode = false;
        let currentNodes = [];
        let currentBuildings = [];

        const CITIES_COORDS = {
            shanghai: { center: [31.2304, 121.4737], zoom: 13 },
            beijing: { center: [39.9042, 116.4074], zoom: 13 },
            shenzhen: { center: [22.5431, 114.0579], zoom: 13 },
            chongqing: { center: [29.5630, 106.5516], zoom: 13 },
            guangzhou: { center: [23.1291, 113.2644], zoom: 13 },
            tokyo: { center: [35.6895, 139.6917], zoom: 13 },
            london: { center: [51.5074, -0.1278], zoom: 13 },
            newyork: { center: [40.7306, -73.9866], zoom: 13 },
            singapore: { center: [1.2833, 103.8500], zoom: 13 },
            paris: { center: [48.8566, 2.3522], zoom: 13 }
        };

        const BASEMAPS = {
            'carto-dark': L.tileLayer('https://{s}.basemaps.cartocdn.com/rastertiles/dark_all/{z}/{x}/{y}.png', {
                subdomains: 'abcd', maxZoom: 19, attribution: '© OpenStreetMap, © CARTO'
            }),
            'gaode': L.tileLayer('https://webrd0{s}.is.autonavi.com/appmaptile?lang=zh_cn&size=1&scale=1&style=8&x={x}&y={y}&z={z}', {
                subdomains: '1234', maxZoom: 18, attribution: '© 高德地图 AutoNavi'
            }),
            'esri-gray': L.tileLayer('https://services.arcgisonline.com/arcgis/rest/services/Canvas/World_Dark_Gray_Base/MapServer/tile/{z}/{y}/{x}', {
                maxZoom: 19, attribution: '© Esri'
            }),
            'osm': L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
                maxZoom: 19, attribution: '© OpenStreetMap'
            }),
            'esri-sat': L.tileLayer('https://services.arcgisonline.com/arcgis/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}', {
                maxZoom: 19, attribution: '© Esri Satellite'
            })
        };

        // 1. Initialize Map
        const initialCfg = CITIES_COORDS.shanghai;
        const map = L.map('map', {
            center: initialCfg.center,
            zoom: initialCfg.zoom,
            zoomControl: false
        });
        L.control.zoom({ position: 'bottom-left' }).addTo(map);

        let activeBasemap = BASEMAPS['carto-dark'].addTo(map);

        // Layer Groups
        const buildingsLayer = L.layerGroup().addTo(map);
        const hexLayer = L.layerGroup().addTo(map);
        const isochroneLayer = L.layerGroup().addTo(map);
        const markersLayer = L.layerGroup().addTo(map);
        const transitHubLayer = L.layerGroup().addTo(map);

        function getViridisColor(val, min, max) {
            const norm = Math.max(0, Math.min(1, (val - min) / Math.max(1e-5, (max - min))));
            if (norm < 0.5) {
                const t = norm * 2;
                const r = Math.round(68 + t * (33 - 68));
                const g = Math.round(1 + t * (144 - 1));
                const b = Math.round(84 + t * (141 - 84));
                return `rgb(${r}, ${g}, ${b})`;
            } else {
                const t = (norm - 0.5) * 2;
                const r = Math.round(33 + t * (253 - 33));
                const g = Math.round(144 + t * (231 - 144));
                const b = Math.round(141 + t * (37 - 141));
                return `rgb(${r}, ${g}, ${b})`;
            }
        }

        async function triggerModelEstimation() {
            const gammaEl = document.getElementById('slider-gamma');
            const bwEl = document.getElementById('slider-bandwidth');
            const kEl = document.getElementById('slider-k');

            const gamma = gammaEl ? parseFloat(gammaEl.value) : 0.25;
            const bandwidth = bwEl ? parseInt(bwEl.value) : 90;
            const k_spatial = kEl ? parseInt(kEl.value) : 8;

            try {
                const res = await fetch('/api/estimate', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ city_id: activeCityKey, gamma, bandwidth, k_spatial })
                });

                if (res.ok) {
                    const data = await res.json();
                    
                    // Update KPIs
                    document.getElementById('hud-metric-r2').textContent = data.metrics.r2;
                    document.getElementById('hud-metric-rho').textContent = data.metrics.rho;
                    document.getElementById('hud-metric-aicc').textContent = data.metrics.aicc;
                    document.getElementById('hud-metric-sqgi').textContent = data.metrics.sqgi;
                    document.getElementById('hud-sim-gmv').textContent = currentLang === 'zh' ? `¥${data.simulation.total_monthly_gmv_wan} 万元/月` : `¥${(data.simulation.total_monthly_gmv_wan/100).toFixed(1)}M / mo`;
                    document.getElementById('hud-sim-vacancy').textContent = data.simulation.avg_corridor_vacancy_rate;

                    currentNodes = data.nodes || [];
                    currentBuildings = data.buildings || [];

                    renderMapFeatures();
                }
            } catch (e) {
                console.error("Model Estimation Error:", e);
            }
        }

        function renderMapFeatures() {
            markersLayer.clearLayers();
            buildingsLayer.clearLayers();
            hexLayer.clearLayers();

            // 1. Render Buildings
            const bldToggle = document.getElementById('layer-toggle-buildings');
            const showBuildings = bldToggle ? bldToggle.checked : true;
            if (showBuildings && currentBuildings && currentBuildings.length > 0) {
                currentBuildings.forEach(b => {
                    const size = Math.sqrt(b.footprint_sqm) / 111320.0 * 0.45;
                    const bounds = [
                        [b.lat - size, b.lng - size],
                        [b.lat + size, b.lng + size]
                    ];
                    const rect = L.rectangle(bounds, {
                        color: '#000',
                        weight: 0.5,
                        fillColor: b.color || '#3b82f6',
                        fillOpacity: 0.85
                    });

                    rect.on('mouseover', () => {
                        document.getElementById('inspect-target-id').textContent = `Building #${b.id}`;
                        document.getElementById('inspect-target-type').textContent = b.land_use;
                        document.getElementById('inspect-store').textContent = `FAR: ${b.far} (${b.floors}F)`;
                        document.getElementById('inspect-int').textContent = `${Math.round(b.height_m)}m Height`;
                        document.getElementById('inspect-tra').textContent = `${b.footprint_sqm} m² Site`;
                        document.getElementById('inspect-beta').textContent = `LOD1 Mesh`;
                        document.getElementById('inspect-green').textContent = `100% Structural`;
                    });

                    buildingsLayer.addLayer(rect);
                });
            }

            // 2. Render Surface Field or Nodes
            if (currentLayerField === 'h3_mesh') {
                renderH3Mesh();
            } else if (currentNodes && currentNodes.length > 0) {
                currentNodes.forEach(node => {
                    let color = '#6366f1';
                    if (currentLayerField === 'beta_int') color = getViridisColor(node.beta_int, 0.0, 25.0);
                    else if (currentLayerField === 'beta_tra') color = getViridisColor(node.beta_tra, -5.0, 15.0);
                    else if (currentLayerField === 'beta_deg') color = getViridisColor(node.beta_deg, 0.0, 10.0);
                    else if (currentLayerField === 'lisa') {
                        if (node.lisa && node.lisa.includes('High-High')) color = '#ef4444';
                        else if (node.lisa && node.lisa.includes('High-Low')) color = '#f97316';
                        else if (node.lisa && node.lisa.includes('Low-High')) color = '#3b82f6';
                        else color = '#64748b';
                    }

                    const marker = L.circleMarker([node.lat, node.lng], {
                        radius: 5,
                        fillColor: color,
                        color: node.is_deficit ? '#f43f5e' : '#030712',
                        weight: node.is_deficit ? 2 : 1,
                        opacity: 1,
                        fillOpacity: 0.9
                    });

                    // Hover Action
                    marker.on('mouseover', () => {
                        document.getElementById('inspect-target-id').textContent = `Target #${node.id}`;
                        document.getElementById('inspect-target-type').textContent = node.lisa || 'Standard Fabric';
                        document.getElementById('inspect-store').textContent = `${parseFloat(node.storefront).toFixed(1)} /km²`;
                        document.getElementById('inspect-int').textContent = `${parseFloat(node.integration).toFixed(3)}`;
                        document.getElementById('inspect-tra').textContent = `${parseFloat(node.transit).toFixed(3)}`;
                        document.getElementById('inspect-beta').textContent = (node.beta_int >= 0 ? '+' : '') + `${parseFloat(node.beta_int).toFixed(3)}`;
                        document.getElementById('inspect-green').textContent = `${(parseFloat(node.green) * 100).toFixed(1)}%`;
                    });

                    // Click Action: 5/10/15min Catchment Isochrones
                    marker.on('click', (e) => {
                        L.DomEvent.stopPropagation(e);
                        drawIsochrones(node.lat, node.lng);
                    });

                    markersLayer.addLayer(marker);
                });
            }
        }

        // Draw 5/10/15 min Reachability Isochrones
        function drawIsochrones(lat, lng) {
            isochroneLayer.clearLayers();

            const ring15 = L.circle([lat, lng], { radius: 1200, color: '#3b82f6', weight: 1.5, dashArray: '4,4', fillColor: '#3b82f6', fillOpacity: 0.08 }).addTo(isochroneLayer);
            const ring10 = L.circle([lat, lng], { radius: 800, color: '#10b981', weight: 1.5, dashArray: '4,4', fillColor: '#10b981', fillOpacity: 0.14 }).addTo(isochroneLayer);
            const ring5 = L.circle([lat, lng], { radius: 400, color: '#f59e0b', weight: 2.0, fillColor: '#f59e0b', fillOpacity: 0.22 }).addTo(isochroneLayer);

            ring5.bindPopup(`<div class="text-xs font-mono-code p-1"><b>Catchment Reachability</b><br>• 5 min: 400m (1,840 pop)<br>• 10 min: 800m (5,200 pop)<br>• 15 min: 1,200m (11,400 pop)</div>`).openPopup();
        }

        async function renderH3Mesh() {
            try {
                const res = await fetch(`/api/spatial/h3-grid?city_id=${activeCityKey}`);
                if (res.ok) {
                    const data = await res.json();
                    data.hexagons.forEach(h => {
                        const color = getViridisColor(h.vitality_index, 0.2, 1.8);
                        const poly = L.polygon(h.polygon, {
                            color: h.sqgi_deficit ? '#f43f5e' : '#334155',
                            weight: h.sqgi_deficit ? 1.5 : 0.8,
                            fillColor: color,
                            fillOpacity: h.sqgi_deficit ? 0.70 : 0.45
                        });

                        poly.on('mouseover', () => {
                            document.getElementById('inspect-target-id').textContent = h.hex_id;
                            document.getElementById('inspect-target-type').textContent = h.sqgi_deficit ? "Deficit Hexagon" : "Standard Mesh";
                            document.getElementById('inspect-store').textContent = `Vitality: ${h.vitality_index}`;
                            document.getElementById('inspect-int').textContent = `H3 Tessellation`;
                            document.getElementById('inspect-tra').textContent = `Res 8 (250m)`;
                            document.getElementById('inspect-beta').textContent = `Hex Core`;
                            document.getElementById('inspect-green').textContent = `${(h.green_coverage * 100).toFixed(1)}%`;
                        });

                        hexLayer.addLayer(poly);
                    });
                }
            } catch (e) {
                console.error(e);
            }
        }

        // Basemap Switcher
        const basemapSel = document.getElementById('basemap-selector');
        if (basemapSel) {
            basemapSel.addEventListener('change', (e) => {
                map.removeLayer(activeBasemap);
                activeBasemap = BASEMAPS[e.target.value] || BASEMAPS['carto-dark'];
                activeBasemap.addTo(map);
            });
        }

        // 3D Isometric View Toggle
        const btnToggle3D = document.getElementById('btn-toggle-3d');
        if (btnToggle3D) {
            btnToggle3D.addEventListener('click', () => {
                is3DMode = !is3DMode;
                const appBody = document.getElementById('app-body');
                const txtBtn3D = document.getElementById('txt-btn-3d');
                if (is3DMode) {
                    appBody.className = "h-screen w-screen flex flex-col relative select-none isometric-3d-active";
                    txtBtn3D.textContent = (currentLang === 'zh' ? "3D轴测: 开启" : "3D Isometric: ON");
                } else {
                    appBody.className = "h-screen w-screen flex flex-col relative select-none isometric-3d-inactive";
                    txtBtn3D.textContent = (currentLang === 'zh' ? "3D轴测: 关闭" : "3D Isometric: OFF");
                }
                setTimeout(() => map.invalidateSize(), 300);
            });
        }

        // Metropolis Switcher
        const citySel = document.getElementById('city-selector');
        if (citySel) {
            citySel.addEventListener('change', (e) => {
                activeCityKey = e.target.value;
                const cfg = CITIES_COORDS[activeCityKey] || CITIES_COORDS.shanghai;
                map.flyTo(cfg.center, cfg.zoom, { duration: 1.2 });
                isochroneLayer.clearLayers();
                transitHubLayer.clearLayers();
                triggerModelEstimation();
            });
        }

        // Layer Surface Switcher
        const layerSel = document.getElementById('select-layer-surface');
        if (layerSel) {
            layerSel.addEventListener('change', (e) => {
                currentLayerField = e.target.value;
                renderMapFeatures();
            });
        }

        // Building Toggle
        const bldToggle = document.getElementById('layer-toggle-buildings');
        if (bldToggle) {
            bldToggle.addEventListener('change', renderMapFeatures);
        }

        // Sliders
        const sliderGamma = document.getElementById('slider-gamma');
        if (sliderGamma) {
            sliderGamma.addEventListener('input', (e) => {
                document.getElementById('val-gamma').textContent = parseFloat(e.target.value).toFixed(2);
            });
        }
        const sliderBw = document.getElementById('slider-bandwidth');
        if (sliderBw) {
            sliderBw.addEventListener('input', (e) => {
                document.getElementById('val-bandwidth').textContent = e.target.value;
            });
        }
        const sliderK = document.getElementById('slider-k');
        if (sliderK) {
            sliderK.addEventListener('input', (e) => {
                document.getElementById('val-k').textContent = e.target.value;
            });
        }

        const btnSolve = document.getElementById('btn-solve-trigger');
        if (btnSolve) {
            btnSolve.addEventListener('click', triggerModelEstimation);
        }

        // Dock Tabs
        const tabLayers = document.getElementById('dock-tab-layers');
        const tabParams = document.getElementById('dock-tab-params');
        const tabCad = document.getElementById('dock-tab-cad');
        const tabScenarios = document.getElementById('dock-tab-scenarios');
        const contentLayers = document.getElementById('dock-content-layers');
        const contentParams = document.getElementById('dock-content-params');
        const contentCad = document.getElementById('dock-content-cad');
        const contentScenarios = document.getElementById('dock-content-scenarios');

        function activateDockTab(btn, content) {
            [tabLayers, tabParams, tabCad, tabScenarios].forEach(b => {
                if (b) b.className = "dock-tab-btn flex-1 py-2 text-slate-400 hover:text-slate-200 flex items-center justify-center space-x-1";
            });
            [contentLayers, contentParams, contentCad, contentScenarios].forEach(c => {
                if (c) c.classList.add('hidden');
            });

            if (btn) btn.className = "dock-tab-btn flex-1 py-2 text-indigo-400 border-b-2 border-indigo-500 flex items-center justify-center space-x-1";
            if (content) content.classList.remove('hidden');
        }

        if (tabLayers) tabLayers.addEventListener('click', () => activateDockTab(tabLayers, contentLayers));
        if (tabParams) tabParams.addEventListener('click', () => activateDockTab(tabParams, contentParams));
        if (tabCad) tabCad.addEventListener('click', () => activateDockTab(tabCad, contentCad));
        if (tabScenarios) tabScenarios.addEventListener('click', () => activateDockTab(tabScenarios, contentScenarios));

        // Generative CAD Transit Tool
        const btnTransitTool = document.getElementById('btn-tool-transit');
        if (btnTransitTool) {
            btnTransitTool.addEventListener('click', () => {
                isCadTransitMode = !isCadTransitMode;
                if (isCadTransitMode) {
                    btnTransitTool.className = "w-full py-2.5 px-3 bg-rose-600/40 border border-rose-500 rounded-xl font-bold text-rose-200 transition flex items-center justify-center space-x-2 cursor-pointer animate-pulse";
                    btnTransitTool.innerHTML = `<i data-lucide="crosshair" class="w-4 h-4 text-rose-400"></i><span>CLICK MAP TO PLACE TRANSIT HUB</span>`;
                    document.getElementById('map').style.cursor = 'crosshair';
                } else {
                    btnTransitTool.className = "w-full py-2.5 px-3 bg-indigo-600/30 hover:bg-indigo-600/50 border border-indigo-500/50 rounded-xl font-bold text-indigo-200 transition flex items-center justify-center space-x-2 cursor-pointer";
                    btnTransitTool.innerHTML = `<i data-lucide="plus-circle" class="w-4 h-4 text-indigo-400"></i><span>Inject Transit Hub on Map</span>`;
                    document.getElementById('map').style.cursor = '';
                }
                if (window.lucide) lucide.createIcons();
            });
        }

        map.on('click', async (e) => {
            if (!isCadTransitMode) return;
            isCadTransitMode = false;
            if (btnTransitTool) {
                btnTransitTool.className = "w-full py-2.5 px-3 bg-indigo-600/30 hover:bg-indigo-600/50 border border-indigo-500/50 rounded-xl font-bold text-indigo-200 transition flex items-center justify-center space-x-2 cursor-pointer";
                btnTransitTool.innerHTML = `<i data-lucide="plus-circle" class="w-4 h-4 text-indigo-400"></i><span>Inject Transit Hub on Map</span>`;
            }
            document.getElementById('map').style.cursor = '';
            if (window.lucide) lucide.createIcons();

            const lat = e.latlng.lat;
            const lng = e.latlng.lng;

            const hubMarker = L.circleMarker([lat, lng], {
                radius: 10,
                fillColor: '#ec4899',
                color: '#ffffff',
                weight: 2.5,
                fillOpacity: 1.0
            }).addTo(transitHubLayer);
            hubMarker.bindPopup("<b>New Multimodal Metro Hub</b><br>+35% Transit Gravity Buffer (500m)").openPopup();

            try {
                const res = await fetch('/api/cad/add-transit', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ lat, lng, catchment_radius_m: 500 })
                });
                if (res.ok) {
                    const data = await res.json();
                    currentNodes = data.nodes || [];
                    renderMapFeatures();
                }
            } catch (err) {
                console.error(err);
            }
        });

        // Planning Scenarios
        async function runScenario(type) {
            try {
                const res = await fetch('/api/scenario/simulate', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ city_id: activeCityKey, intervention_type: type })
                });
                if (res.ok) {
                    const data = await res.json();
                    currentNodes = data.nodes || [];
                    renderMapFeatures();
                    alert(`Scenario Simulation Applied (${type}):\n- Vitality Uplift: ${data.impact_summary.total_vitality_gain_pct}\n- Deficit Tracts Remediated: ${data.impact_summary.deficit_tracts_remediated}\n- Equity Impact: ${data.impact_summary.sqgi_improvement}`);
                }
            } catch (err) {
                console.error(err);
            }
        }

        const btnScenPark = document.getElementById('btn-scen-park');
        if (btnScenPark) btnScenPark.addEventListener('click', () => runScenario('pocket_park_injection'));
        const btnScenPed = document.getElementById('btn-scen-pedestrian');
        if (btnScenPed) btnScenPed.addEventListener('click', () => runScenario('pedestrian_activation'));
        const btnScenTod = document.getElementById('btn-scen-tod');
        if (btnScenTod) btnScenTod.addEventListener('click', () => runScenario('transit_tod'));

        // Parcel Statutory Audit
        const btnAudit = document.getElementById('btn-run-parcel-audit');
        if (btnAudit) {
            btnAudit.addEventListener('click', async () => {
                const landUse = document.getElementById('cad-land-use').value;
                const targetFar = parseFloat(document.getElementById('cad-target-far').value);
                const greenSqm = parseFloat(document.getElementById('cad-green-sqm').value);

                try {
                    const res = await fetch('/api/cad/audit-parcel', {
                        method: 'POST',
                        headers: { 'Content-Type': 'application/json' },
                        body: JSON.stringify({
                            land_use_code: landUse,
                            target_far: targetFar,
                            contributed_green_sqm: greenSqm,
                            total_site_sqm: 1500.0
                        })
                    });
                    if (res.ok) {
                        const audit = await res.json();
                        alert(`GB 50137 Compliance Audit Result:\n- Land Use: ${audit.land_use_code} (${audit.standard_name})\n- Target FAR: ${audit.target_far}\n- Allowable Cap: ${audit.allowable_far} (Bonus: +${audit.earned_far_bonus})\n- Green Ratio: ${audit.green_ratio_pct}%\n- Audit Status: ${audit.is_compliant ? 'PASS (Compliant)' : 'FAIL (Exceeds Limit)'}\n\n${audit.statutory_clause}`);
                    }
                } catch (e) {
                    console.error(e);
                }
            });
        }

        // Export Dossier Action
        const btnExport = document.getElementById('btn-export-dossier');
        if (btnExport) {
            btnExport.addEventListener('click', async () => {
                const res = await fetch(`/api/report/generate?lang=${currentLang}`);
                const text = await res.text();
                const blob = new Blob([text], { type: 'text/plain' });
                const url = URL.createObjectURL(blob);
                const a = document.createElement('a');
                a.href = url;
                a.download = `URB-REG-${activeCityKey.toUpperCase()}-AUDIT-DOSSIER.txt`;
                a.click();
            });
        }

        // Bilingual Switcher Dictionary
        const I18N = {
            en: {
                brandSub: "Mission-Critical Spatial Graph AI & Generative CAD Suite",
                btn3d: (is3D) => is3D ? "3D Isometric: ON" : "3D Isometric: OFF",
                langLabel: "中文 / EN",
                btnSolve: "Solve Model",
                btnDossier: "Export Dossier",
                tabLayers: "Layers",
                tabParams: "Econometrics",
                tabCad: "CAD Studio",
                tabScenarios: "Scenarios",
                hdrLayers: "Digital Twin Spatial Layers",
                layerSurface: "Spatial Parameter Field",
                layerBld: "3D Building Massing (LOD1)",
                layerIsochrone: "Reachability Isochrones",
                isochroneHint: "Click any street node on map to trigger 5 / 10 / 15-minute walking catchment waves.",
                hdrParams: "Profile S2SLS-PCG Hyperparameters",
                lblGamma: "Manifold Stiffness (γ)",
                lblBw: "Adaptive Bandwidth (b nodes)",
                lblK: "Spatial Lag Neighbors (k)",
                hdrCad: "Generative Spatial Intervention",
                toolTransit: "Inject Transit Hub on Map",
                cadAuditor: "GB 50137 FAR Bonus Auditor",
                cadLu: "Land Use Zoning:",
                cadPropFar: "Proposed FAR:",
                cadGreen: "Green Pocket Area (m²):",
                btnRunAudit: "Audit Compliance (GB 50137)",
                hdrScenarios: "Planning Intervention Presets",
                scenParkTitle: "Inject 15 Pocket Parks",
                scenParkDesc: "Converts target deficit tracts into pocket greenery, reducing SQGI Gini by 0.041.",
                scenPedTitle: "Pedestrianize Historic Alleys",
                scenPedDesc: "Increases metric permeability by +12% and boosts storefront density by +18%.",
                scenTodTitle: "Add Cross-River Metro TOD",
                scenTodDesc: "Boosts transit gravity access by +35% within 500m catchment buffers.",
                hudTitle: "Solver Telemetry & KPIs",
                simTitle: "10k Pedestrian Flow & GMV",
                simGmvLbl: "Corridor Retail GMV:",
                simVacLbl: "Corridor Vacancy:"
            },
            zh: {
                brandSub: "核心空间图计算 AI、3D 数字孪生与生成式规划 CAD 系统",
                btn3d: (is3D) => is3D ? "3D轴测: 开启" : "3D轴测: 关闭",
                langLabel: "EN / 中文",
                btnSolve: "执行模型求解",
                btnDossier: "导出法定案卷",
                tabLayers: "图层",
                tabParams: "空间计量",
                tabCad: "规划CAD",
                tabScenarios: "方案推演",
                hdrLayers: "数字孪生全要素空间图层",
                layerSurface: "空间变参数场",
                layerBld: "3D 建筑白模体块 (LOD1)",
                layerIsochrone: "多模态可达性等时圈",
                isochroneHint: "点击地图上任意街道节点，即可触发 5 / 10 / 15 分钟步行可达圈圈层。",
                hdrParams: "S2SLS-PCG 求解器超参数调优",
                lblGamma: "图流形刚度系数 (γ)",
                lblBw: "自适应空间带宽 (b 节点数)",
                lblK: "空间滞后近邻数 (k-NN)",
                hdrCad: "生成式空间干预工具箱",
                toolTransit: "在地图上插桩新地铁交通枢纽",
                cadAuditor: "GB 50137 容积率转移奖励核算器",
                cadLu: "用地性质代码:",
                cadPropFar: "申报容积率 (FAR):",
                cadGreen: "贡献微绿地面积 (m²):",
                btnRunAudit: "核定国家标准合规性 (GB 50137)",
                hdrScenarios: "规划干预情景预设推演",
                scenParkTitle: "注入 15 处口袋微绿地",
                scenParkDesc: "将目标空间正义赤字单元转化为口袋绿地，基尼系数显著下降 0.041。",
                scenPedTitle: "历史街巷步行化激活",
                scenPedDesc: "拓扑渗透度提升 +12%，沿街商业店铺密度提升 +18%。",
                scenTodTitle: "过江轨道交通 TOD 延伸",
                scenTodDesc: "500m 缓冲区内公共交通重力可达性提升 +35%。",
                hudTitle: "求解器遥测与核心 KPI",
                simTitle: "万人微观客流与商圈 GMV",
                simGmvLbl: "街区沿街月均 GMV:",
                simVacLbl: "预期商业空置率:"
            }
        };

        const btnLang = document.getElementById('btn-lang-toggle');
        if (btnLang) {
            btnLang.addEventListener('click', () => {
                currentLang = (currentLang === 'en' ? 'zh' : 'en');
                const t = I18N[currentLang];

                document.getElementById('txt-brand-sub').textContent = t.brandSub;
                document.getElementById('txt-btn-3d').textContent = t.btn3d(is3DMode);
                document.getElementById('txt-lang-label').textContent = t.langLabel;
                document.getElementById('txt-btn-solve').textContent = t.btnSolve;
                document.getElementById('txt-btn-dossier').textContent = t.btnDossier;
                document.getElementById('txt-tab-layers').textContent = t.tabLayers;
                document.getElementById('txt-tab-params').textContent = t.tabParams;
                document.getElementById('txt-tab-cad').textContent = t.tabCad;
                document.getElementById('txt-tab-scenarios').textContent = t.tabScenarios;
                document.getElementById('txt-hdr-layers').textContent = t.hdrLayers;
                document.getElementById('txt-layer-surface').textContent = t.layerSurface;
                document.getElementById('txt-layer-bld').textContent = t.layerBld;
                document.getElementById('txt-layer-isochrone').textContent = t.layerIsochrone;
                document.getElementById('txt-isochrone-hint').textContent = t.isochroneHint;
                document.getElementById('txt-hdr-params').textContent = t.hdrParams;
                document.getElementById('txt-lbl-gamma').textContent = t.lblGamma;
                document.getElementById('txt-lbl-bw').textContent = t.lblBw;
                document.getElementById('txt-lbl-k').textContent = t.lblK;
                document.getElementById('txt-hdr-cad').textContent = t.hdrCad;
                document.getElementById('txt-tool-transit').textContent = t.toolTransit;
                document.getElementById('txt-cad-auditor').textContent = t.cadAuditor;
                document.getElementById('txt-cad-lu').textContent = t.cadLu;
                document.getElementById('txt-cad-prop-far').textContent = t.cadPropFar;
                document.getElementById('txt-cad-green').textContent = t.cadGreen;
                document.getElementById('txt-btn-run-audit').textContent = t.btnRunAudit;
                document.getElementById('txt-hdr-scenarios').textContent = t.hdrScenarios;
                document.getElementById('txt-scen-park-title').textContent = t.scenParkTitle;
                document.getElementById('txt-scen-park-desc').textContent = t.scenParkDesc;
                document.getElementById('txt-scen-ped-title').textContent = t.scenPedTitle;
                document.getElementById('txt-scen-ped-desc').textContent = t.scenPedDesc;
                document.getElementById('txt-scen-tod-title').textContent = t.scenTodTitle;
                document.getElementById('txt-scen-tod-desc').textContent = t.scenTodDesc;
                document.getElementById('txt-hud-title').textContent = t.hudTitle;
                document.getElementById('txt-sim-title').textContent = t.simTitle;
                document.getElementById('txt-sim-gmv-lbl').textContent = t.simGmvLbl;
                document.getElementById('txt-sim-vac-lbl').textContent = t.simVacLbl;

                const gmvVal = document.getElementById('hud-sim-gmv');
                if (currentLang === 'zh') {
                    gmvVal.textContent = '¥12,480 万元/月';
                } else {
                    gmvVal.textContent = '¥124.8M / mo';
                }
            });
        }

        // Initial trigger
        triggerModelEstimation();
    });
})();
