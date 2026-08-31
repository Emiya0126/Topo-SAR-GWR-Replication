// UrbanTopo::GeoTwin Master WebGL Controller v5.0
document.addEventListener('DOMContentLoaded', () => {
    lucide.createIcons();

    let currentLang = "en"; // "en" | "zh"
    let activeCityKey = "shanghai";
    let currentLayerField = "beta_int";
    let isCadTransitMode = false;
    let currentNodes = [];
    let currentBuildings = [];

    const CITIES_COORDS = {
        shanghai: { center: [121.4737, 31.2304], zoom: 14.2, pitch: 55, bearing: -15 },
        beijing: { center: [116.4074, 39.9042], zoom: 14.0, pitch: 50, bearing: 0 },
        shenzhen: { center: [114.0579, 22.5431], zoom: 14.2, pitch: 60, bearing: 20 },
        chongqing: { center: [106.5516, 29.5630], zoom: 14.5, pitch: 65, bearing: -30 },
        guangzhou: { center: [113.2644, 23.1291], zoom: 14.0, pitch: 50, bearing: 10 },
        tokyo: { center: [139.6917, 35.6895], zoom: 14.5, pitch: 60, bearing: -20 },
        london: { center: [-0.1278, 51.5074], zoom: 14.0, pitch: 50, bearing: 15 },
        newyork: { center: [-73.9866, 40.7306], zoom: 14.5, pitch: 60, bearing: 25 },
        singapore: { center: [103.8500, 1.2833], zoom: 14.5, pitch: 55, bearing: -10 },
        paris: { center: [2.3522, 48.8566], zoom: 14.0, pitch: 45, bearing: 0 }
    };

    const BASEMAP_TILES = {
        'carto-dark': [
            'https://a.basemaps.cartocdn.com/rastertiles/dark_all/{z}/{x}/{y}.png',
            'https://b.basemaps.cartocdn.com/rastertiles/dark_all/{z}/{x}/{y}.png',
            'https://c.basemaps.cartocdn.com/rastertiles/dark_all/{z}/{x}/{y}.png',
            'https://d.basemaps.cartocdn.com/rastertiles/dark_all/{z}/{x}/{y}.png'
        ],
        'esri-dark': [
            'https://services.arcgisonline.com/arcgis/rest/services/Canvas/World_Dark_Gray_Base/MapServer/tile/{z}/{y}/{x}'
        ],
        'osm-standard': [
            'https://tile.openstreetmap.org/{z}/{x}/{y}.png'
        ],
        'esri-satellite': [
            'https://services.arcgisonline.com/arcgis/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}'
        ]
    };

    const initialConfig = CITIES_COORDS.shanghai;
    const map = new maplibregl.Map({
        container: 'map-container',
        style: {
            version: 8,
            sources: {
                'basemap-source': {
                    type: 'raster',
                    tiles: BASEMAP_TILES['carto-dark'],
                    tileSize: 256,
                    attribution: '© OpenStreetMap contributors, © CARTO'
                }
            },
            layers: [
                {
                    id: 'basemap-layer',
                    type: 'raster',
                    source: 'basemap-source',
                    minzoom: 0,
                    maxzoom: 20
                }
            ]
        },
        center: initialConfig.center,
        zoom: initialConfig.zoom,
        pitch: initialConfig.pitch,
        bearing: initialConfig.bearing,
        antialias: true
    });

    map.addControl(new maplibregl.NavigationControl(), 'bottom-left');

    window.addEventListener('resize', () => map.resize());

    map.on('load', () => {
        map.resize();

        // 1. Add 3D Building Extrusion Layer
        map.addSource('buildings-lod1-source', {
            type: 'geojson',
            data: { type: 'FeatureCollection', features: [] }
        });

        map.addLayer({
            id: '3d-buildings-lod1',
            type: 'fill-extrusion',
            source: 'buildings-lod1-source',
            paint: {
                'fill-extrusion-color': ['get', 'color'],
                'fill-extrusion-height': ['get', 'height'],
                'fill-extrusion-base': 0,
                'fill-extrusion-opacity': 0.85
            }
        });

        // 2. Add Topological Nodes GeoJSON Source
        map.addSource('topo-nodes-source', {
            type: 'geojson',
            data: { type: 'FeatureCollection', features: [] }
        });

        // Glowing Point Layer
        map.addLayer({
            id: 'topo-nodes-points',
            type: 'circle',
            source: 'topo-nodes-source',
            paint: {
                'circle-radius': ['interpolate', ['linear'], ['zoom'], 11, 3.5, 14, 6, 17, 10],
                'circle-color': ['get', 'color'],
                'circle-stroke-width': 1.5,
                'circle-stroke-color': '#0f172a',
                'circle-opacity': 0.95
            }
        });

        // 3. Hex H3 Mesh Source
        map.addSource('hex-h3-source', {
            type: 'geojson',
            data: { type: 'FeatureCollection', features: [] }
        });

        map.addLayer({
            id: 'hex-h3-layer',
            type: 'fill-extrusion',
            source: 'hex-h3-source',
            paint: {
                'fill-extrusion-color': ['get', 'color'],
                'fill-extrusion-height': ['get', 'elevation'],
                'fill-extrusion-base': 0,
                'fill-extrusion-opacity': 0.65
            },
            layout: { visibility: 'none' }
        });

        // Hover Tooltips
        map.on('mousemove', '3d-buildings-lod1', (e) => {
            if (e.features && e.features.length > 0) {
                const f = e.features[0].properties;
                document.getElementById('inspect-target-id').textContent = `Building #${f.id || 'B0842'}`;
                document.getElementById('inspect-target-type').textContent = `${f.land_use || 'Commercial'}`;
                document.getElementById('inspect-store').textContent = `FAR: ${f.far || '3.5'} (${f.floors || '8'}F)`;
                document.getElementById('inspect-int').textContent = `${Math.round(f.height || 28)}m Height`;
                document.getElementById('inspect-tra').textContent = `${f.footprint_sqm || 1200} m² Site`;
                document.getElementById('inspect-beta').textContent = `LOD1 Mesh`;
                document.getElementById('inspect-green').textContent = `100% Structural`;
            }
        });

        map.on('mousemove', 'topo-nodes-points', (e) => {
            if (e.features && e.features.length > 0) {
                const p = e.features[0].properties;
                document.getElementById('inspect-target-id').textContent = `Target #${p.node_id}`;
                document.getElementById('inspect-target-type').textContent = p.lisa_quadrant || 'Standard Fabric';
                document.getElementById('inspect-store').textContent = `${parseFloat(p.storefront).toFixed(1)} /km²`;
                document.getElementById('inspect-int').textContent = `${parseFloat(p.integration).toFixed(3)}`;
                document.getElementById('inspect-tra').textContent = `${parseFloat(p.transit).toFixed(3)}`;
                document.getElementById('inspect-beta').textContent = (p.beta_int >= 0 ? '+' : '') + `${parseFloat(p.beta_int).toFixed(3)}`;
                document.getElementById('inspect-green').textContent = `${(parseFloat(p.green) * 100).toFixed(1)}%`;
            }
        });

        triggerModelEstimation();
    });

    // Basemap Switcher
    const basemapSel = document.getElementById('basemap-selector');
    if (basemapSel) {
        basemapSel.addEventListener('change', (e) => {
            const tileUrls = BASEMAP_TILES[e.target.value] || BASEMAP_TILES['carto-dark'];
            if (map.getSource('basemap-source')) {
                map.removeLayer('basemap-layer');
                map.removeSource('basemap-source');
                map.addSource('basemap-source', {
                    type: 'raster',
                    tiles: tileUrls,
                    tileSize: 256
                });
                map.addLayer({
                    id: 'basemap-layer',
                    type: 'raster',
                    source: 'basemap-source',
                    minzoom: 0,
                    maxzoom: 20
                }, '3d-buildings-lod1');
            }
        });
    }

    function getViridisColor(val, min, max) {
        const norm = Math.max(0, Math.min(1, (val - min) / (max - min)));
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
        const gamma = parseFloat(document.getElementById('slider-gamma').value);
        const bandwidth = parseInt(document.getElementById('slider-bandwidth').value);
        const k_spatial = parseInt(document.getElementById('slider-k').value);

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

                currentNodes = data.nodes;
                currentBuildings = data.buildings;

                updateMapData();
            }
        } catch (e) {
            console.error(e);
        }
    }

    function updateMapData() {
        if (!map.getSource('buildings-lod1-source')) return;

        // 1. Update Buildings GeoJSON (3D Extrusion)
        const scale = parseFloat(document.getElementById('input-bld-scale').value);
        const bldFeatures = currentBuildings.map(b => {
            const size = Math.sqrt(b.footprint_sqm) / 111320.0 * 0.45;
            const lng = b.lng;
            const lat = b.lat;
            return {
                type: 'Feature',
                properties: {
                    id: b.id,
                    height: b.height_m * scale,
                    color: b.color,
                    land_use: b.land_use,
                    far: b.far,
                    floors: b.floors,
                    footprint_sqm: b.footprint_sqm
                },
                geometry: {
                    type: 'Polygon',
                    coordinates: [[
                        [lng - size, lat - size],
                        [lng + size, lat - size],
                        [lng + size, lat + size],
                        [lng - size, lat + size],
                        [lng - size, lat - size]
                    ]]
                }
            };
        });
        map.getSource('buildings-lod1-source').setData({ type: 'FeatureCollection', features: bldFeatures });

        // 2. Update Topological Nodes GeoJSON
        const nodeFeatures = currentNodes.map(n => {
            let color = '#6366f1';
            if (currentLayerField === 'beta_int') color = getViridisColor(n.beta_int, 0.0, 25.0);
            else if (currentLayerField === 'beta_tra') color = getViridisColor(n.beta_tra, -5.0, 15.0);
            else if (currentLayerField === 'beta_deg') color = getViridisColor(n.beta_deg, 0.0, 10.0);
            else if (currentLayerField === 'lisa') {
                if (n.lisa.includes('High-High')) color = '#ef4444';
                else if (n.lisa.includes('High-Low')) color = '#f97316';
                else if (n.lisa.includes('Low-High')) color = '#3b82f6';
                else color = '#64748b';
            }

            return {
                type: 'Feature',
                properties: {
                    node_id: n.id,
                    color: color,
                    storefront: n.storefront,
                    integration: n.integration,
                    transit: n.transit,
                    beta_int: n.beta_int,
                    green: n.green,
                    lisa_quadrant: n.lisa
                },
                geometry: {
                    type: 'Point',
                    coordinates: [n.lng, n.lat]
                }
            };
        });
        map.getSource('topo-nodes-source').setData({ type: 'FeatureCollection', features: nodeFeatures });
    }

    // Camera Presets
    document.getElementById('cam-preset-3d').addEventListener('click', () => {
        map.easeTo({ pitch: 55, bearing: -15, duration: 1000 });
    });
    document.getElementById('cam-preset-top').addEventListener('click', () => {
        map.easeTo({ pitch: 0, bearing: 0, duration: 1000 });
    });
    document.getElementById('cam-preset-ortho').addEventListener('click', () => {
        map.easeTo({ pitch: 30, bearing: 45, duration: 1000 });
    });

    // Dock Tabs
    const tabLayers = document.getElementById('dock-tab-layers');
    const tabParams = document.getElementById('dock-tab-params');
    const tabCad = document.getElementById('dock-tab-cad');
    const contentLayers = document.getElementById('dock-content-layers');
    const contentParams = document.getElementById('dock-content-params');
    const contentCad = document.getElementById('dock-content-cad');

    function activateDockTab(btn, content) {
        [tabLayers, tabParams, tabCad].forEach(b => {
            b.className = "dock-tab-btn flex-1 py-2 text-slate-400 hover:text-slate-200 flex items-center justify-center space-x-1";
        });
        [contentLayers, contentParams, contentCad].forEach(c => c.classList.add('hidden'));

        btn.className = "dock-tab-btn flex-1 py-2 text-indigo-400 border-b-2 border-indigo-500 flex items-center justify-center space-x-1";
        content.classList.remove('hidden');
    }

    tabLayers.addEventListener('click', () => activateDockTab(tabLayers, contentLayers));
    tabParams.addEventListener('click', () => activateDockTab(tabParams, contentParams));
    tabCad.addEventListener('click', () => activateDockTab(tabCad, contentCad));

    // City Switcher
    document.getElementById('city-selector').addEventListener('change', (e) => {
        activeCityKey = e.target.value;
        const cfg = CITIES_COORDS[activeCityKey] || CITIES_COORDS.shanghai;
        map.flyTo({ center: cfg.center, zoom: cfg.zoom, pitch: cfg.pitch, bearing: cfg.bearing, duration: 1500 });
        triggerModelEstimation();
    });

    // Layer Selector
    document.getElementById('select-layer-surface').addEventListener('change', (e) => {
        currentLayerField = e.target.value;
        if (currentLayerField === 'h3_mesh') {
            map.setLayoutProperty('topo-nodes-points', 'visibility', 'none');
            map.setLayoutProperty('hex-h3-layer', 'visibility', 'visible');
            loadH3Mesh();
        } else {
            map.setLayoutProperty('topo-nodes-points', 'visibility', 'visible');
            map.setLayoutProperty('hex-h3-layer', 'visibility', 'none');
            updateMapData();
        }
    });

    async function loadH3Mesh() {
        try {
            const res = await fetch(`/api/spatial/h3-grid?city_id=${activeCityKey}`);
            if (res.ok) {
                const data = await res.json();
                const hexFeatures = data.hexagons.map(h => ({
                    type: 'Feature',
                    properties: {
                        hex_id: h.hex_id,
                        color: getViridisColor(h.vitality_index, 0.2, 1.8),
                        elevation: h.vitality_index * 120.0,
                        vitality: h.vitality_index
                    },
                    geometry: {
                        type: 'Polygon',
                        coordinates: [h.polygon]
                    }
                }));
                map.getSource('hex-h3-source').setData({ type: 'FeatureCollection', features: hexFeatures });
            }
        } catch (e) {
            console.error(e);
        }
    }

    // Sliders
    document.getElementById('input-bld-scale').addEventListener('input', (e) => {
        document.getElementById('val-bld-scale').textContent = `${parseFloat(e.target.value).toFixed(1)}x`;
        updateMapData();
    });

    document.getElementById('slider-gamma').addEventListener('input', (e) => {
        document.getElementById('val-gamma').textContent = parseFloat(e.target.value).toFixed(2);
    });
    document.getElementById('slider-bandwidth').addEventListener('input', (e) => {
        document.getElementById('val-bandwidth').textContent = e.target.value;
    });
    document.getElementById('slider-k').addEventListener('input', (e) => {
        document.getElementById('val-k').textContent = e.target.value;
    });

    document.getElementById('btn-solve-trigger').addEventListener('click', triggerModelEstimation);

    // CAD Transit Injector
    const btnTransitTool = document.getElementById('btn-tool-transit');
    btnTransitTool.addEventListener('click', () => {
        isCadTransitMode = !isCadTransitMode;
        if (isCadTransitMode) {
            btnTransitTool.className = "w-full py-2.5 px-3 bg-rose-600/40 border border-rose-500 rounded-xl font-bold text-rose-200 transition flex items-center justify-center space-x-2 cursor-pointer animate-pulse";
            btnTransitTool.innerHTML = `<i data-lucide="crosshair" class="w-4 h-4 text-rose-400"></i><span>CLICK 3D MAP TO PLACE HUB</span>`;
            map.getCanvas().style.cursor = 'crosshair';
        } else {
            btnTransitTool.className = "w-full py-2.5 px-3 bg-indigo-600/30 hover:bg-indigo-600/50 border border-indigo-500/50 rounded-xl font-bold text-indigo-200 transition flex items-center justify-center space-x-2 cursor-pointer";
            btnTransitTool.innerHTML = `<i data-lucide="plus-circle" class="w-4 h-4 text-indigo-400"></i><span>Inject Transit Hub on 3D Map</span>`;
            map.getCanvas().style.cursor = '';
        }
        lucide.createIcons();
    });

    map.on('click', async (e) => {
        if (!isCadTransitMode) return;
        isCadTransitMode = false;
        btnTransitTool.className = "w-full py-2.5 px-3 bg-indigo-600/30 hover:bg-indigo-600/50 border border-indigo-500/50 rounded-xl font-bold text-indigo-200 transition flex items-center justify-center space-x-2 cursor-pointer";
        btnTransitTool.innerHTML = `<i data-lucide="plus-circle" class="w-4 h-4 text-indigo-400"></i><span>Inject Transit Hub on 3D Map</span>`;
        map.getCanvas().style.cursor = '';
        lucide.createIcons();

        try {
            const res = await fetch('/api/cad/add-transit', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ lat: e.lngLat.lat, lng: e.lngLat.lng, catchment_radius_m: 500 })
            });
            if (res.ok) {
                const data = await res.json();
                currentNodes = data.nodes;
                updateMapData();
            }
        } catch (err) {
            console.error(err);
        }
    });

    // Parcel Audit
    document.getElementById('btn-run-parcel-audit').addEventListener('click', async () => {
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
                alert(`GB 50137 Compliance Audit Result:\n- Land Use: ${audit.land_use_code} (${audit.standard_name})\n- Allowable FAR: ${audit.allowable_far} (Bonus: +${audit.earned_far_bonus})\n- Status: ${audit.is_compliant ? 'PASS (Compliant)' : 'FAIL (Exceeds Limit)'}`);
            }
        } catch (e) {
            console.error(e);
        }
    });

    // Export Dossier
    document.getElementById('btn-export-dossier').addEventListener('click', async () => {
        const res = await fetch(`/api/report/generate?lang=${currentLang}`);
        const text = await res.text();
        const blob = new Blob([text], { type: 'text/plain' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `URB-REG-${activeCityKey.toUpperCase()}-AUDIT-DOSSIER.txt`;
        a.click();
    });

    // Bilingual Toggle
    document.getElementById('btn-lang-toggle').addEventListener('click', () => {
        currentLang = (currentLang === 'en' ? 'zh' : 'en');
        document.getElementById('txt-lang-label').textContent = (currentLang === 'zh' ? 'EN / 中文' : '中文 / EN');
        document.getElementById('txt-btn-solve').textContent = (currentLang === 'zh' ? '执行求解' : 'Solve Model');
        document.getElementById('hud-sim-gmv').textContent = (currentLang === 'zh' ? '¥12,480 万元/月' : '¥124.8M / mo');
    });
});
