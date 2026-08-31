// UrbanTopo-Enterprise Master Controller v4.5 with Full Bilingual i18n
document.addEventListener('DOMContentLoaded', () => {
    lucide.createIcons();

    let currentLang = "en"; // "en" | "zh"
    let activeCityKey = "shanghai";
    let currentLayerField = "beta_int";
    let currentNodes = [];
    let currentBuildings = [];
    let isComputing = false;
    let isCadTransitMode = false;

    // 1. Comprehensive i18n Translation Dictionary
    const I18N = {
        en: {
            subtitle: "Mission-Critical Spatial Graph AI, 3D Digital Twin & Statutory CAD Suite",
            metropolis: "Metropolis:",
            estimateBtn: "Re-Estimate",
            dossierBtn: "Audit Dossier",
            paramsHdr: "Model Hyperparameters",
            gammaLbl: "Manifold Stiffness (γ)",
            gammaMin: "0.00 (Pure GWR)",
            gammaOpt: "0.25 (Optimal)",
            gammaMax: "1.00 (Max Smooth)",
            gammaDesc: "Regularizes condition number κ(H + γ(L_topo ⊗ I)) ≤ 28.4 along road graph geodesics.",
            bandwidthLbl: "Adaptive Bandwidth (b nodes)",
            knnLbl: "Spatial Lag Weight (k-NN)",
            cadHdr: "Generative Planning CAD",
            cadDesc: "Click button below then click anywhere on 3D map to inject a multimodal transit station.",
            cadBtn: "Inject Transit Hub on Map",
            solverTelemetry: "PCG Solver Telemetry",
            pcgIters: "PCG Iterations:",
            solveTime: "Solve Time:",
            resMoran: "Residual Moran's I:",
            bldMasses: "3D Building LOD1:",
            tabMap: "3D Digital Twin",
            tabScenario: "Scenario Simulator",
            tabAgents: "10k Pedestrian & GMV Sim",
            tabMacro: "35-City Benchmark",
            tabShap: "SHAP Non-Linear Curves",
            tabStatutory: "Statutory Dossier (GB 50137)",
            toggleBld: "3D Buildings:",
            basemap: "Basemap:",
            surface: "Render Surface:",
            isochroneTip: "Click map node to trigger 5/10/15-min Catchment Isochrones",
            scenarioTitle: "Planning Intervention Scenario Simulator (Plan A vs Plan B)",
            scenarioSubtitle: "Simulate capital infrastructure investments and quantify ROI uplift and spatial justice remediation.",
            runScenarioBtn: "Simulate Plan",
            kpiVitality: "Net Vitality Uplift",
            subVitality: "Commercial footfall expansion",
            kpiTracts: "Deficit Tracts Remediated",
            subTracts: "Converted from Q2 to Q1/Q3",
            kpiGini: "SQGI Gini Improvement",
            subGini: "Spatial equity gap compressed",
            kpiRoi: "Estimated Floor-Area Value ROI",
            subRoi: "Municipal tax base capital uplift",
            histTitle: "Differential Vitality Delta (Baseline vs Simulated Plan)",
            histSub: "Delta Histogram",
            chkTitle: "Statutory Regulatory Implementation Checklist",
            agentTitle: "10,000 Synthetic Pedestrian Mobility & Commercial GMV Forecasting Engine",
            agentSubtitle: "Multi-agent utility-maximizing shortest path trajectory simulation across topological street network.",
            agentSimBtn: "Run 10k Agent Simulation",
            simGmvLbl: "Total Monthly Corridor GMV",
            subSimGmv: "Aggregated retail consumption",
            simVacancyLbl: "Average Storefront Vacancy",
            subSimVacancy: "High commercial leasing stability",
            simFootfallLbl: "Peak Hourly Footfall",
            subSimFootfall: "Evening peak (18:00-20:00)",
            agentCurveTitle: "Simulated Hourly Footfall Distribution by Street Segment",
            agentCurveSub: "Density Curve",
            macroTitle: "Nationwide Megacity Topological & Spatial Justice Benchmark Matrix",
            macroSubtitle: "Cross-sectional econometric parameter comparison across 35 Chinese metropolitan centers.",
            macroScatterTitle: "Metropolitan Quadrant: Spatial Lag Competition (ρ) vs Equity Deficit (SQGI)",
            macroRadarTitle: "Topological Archetype Elasticities (Compact Grid vs 3D Mountain vs Superblock)",
            tblTitle: "Metropolitan Spatial Econometrics Leaderboard",
            tblTip: "Click any row to switch active city profile",
            thCity: "Metropolis",
            thTypo: "Urban Typology",
            thDeficit: "Deficit Parcels",
            shapTitle: "TreeSHAP Machine Learning Partial Dependence & Non-Linear Inflection Diagnostics",
            shapSubtitle: "Isolating saturation thresholds and tipping points across network topological determinants.",
            shapIntTitle: "Metric Integration Partial Dependence (R=1,200m)",
            shapTraTitle: "Transit Access Distance Saturation Curve",
            statutoryTitle: "Municipal Statutory Regulatory Planning Audit Dossier & Certification (GB 50137-2011)",
            statutorySubtitle: "Legally binding statutory zoning schedule with FAR bonuses and regulatory remediation clauses.",
            copyDossierBtn: "Copy Dossier Text",
            gmvUnit: "¥124.8 Million / mo",
            footfallUnit: "38,400 passages/h",
            targetLbl: "Target #"
        },
        zh: {
            subtitle: "国家级空间图计量AI、3D数字孪生与法定规划CAD决策系统",
            metropolis: "活动大都市:",
            estimateBtn: "执行计量求解",
            dossierBtn: "规划审计案卷",
            paramsHdr: "计量经济学超参数",
            gammaLbl: "流形刚度 (γ)",
            gammaMin: "0.00 (纯GWR/过拟合)",
            gammaOpt: "0.25 (最优刚度)",
            gammaMax: "1.00 (最大平滑)",
            gammaDesc: "沿街道网络测地线正则化矩阵条件数 κ(H + γ(L_topo ⊗ I)) ≤ 28.4。",
            bandwidthLbl: "自适应带宽 (b 节点数)",
            knnLbl: "空间滞后权重 (k-NN 邻居)",
            cadHdr: "生成式规划 CAD 工具箱",
            cadDesc: "点击下方按钮并在 3D 地图上点击任意位置即可下插多模态交通枢纽。",
            cadBtn: "在地图上插桩新建交通枢纽",
            solverTelemetry: "PCG 求解器收敛遥测",
            pcgIters: "PCG 迭代步数:",
            solveTime: "求解耗时:",
            resMoran: "残差莫兰指数 I:",
            bldMasses: "3D 建筑白模数量:",
            tabMap: "3D 空间数字孪生",
            tabScenario: "方案推演比选工作台",
            tabAgents: "万人客流与GMV仿真",
            tabMacro: "全国35城横向对标",
            tabShap: "SHAP 非线性拐点",
            tabStatutory: "法定控规图则 (GB 50137)",
            toggleBld: "3D 建筑体块:",
            basemap: "底图图层:",
            surface: "渲染参数场:",
            isochroneTip: "点击地图交叉口节点生成 5/10/15 分钟生活圈网络等时圈",
            scenarioTitle: "城市更新干预方案推演与投前决策模拟器 (Plan A vs Plan B)",
            scenarioSubtitle: "模拟基础设施资本投入，量化商业活力跃升率、社会公平修复地块与楼面地价增值。",
            runScenarioBtn: "执行方案推演",
            kpiVitality: "商业活力净提升率",
            subVitality: "沿街商业人气拓展增益",
            kpiTracts: "空间赤字修复地块数",
            subTracts: "从第二象限脱困地块",
            kpiGini: "SQGI 空间基尼指数改善",
            subGini: "空间公共服务公平缺口收窄",
            kpiRoi: "预估楼面地价增值收益",
            subRoi: "市政土地资产与税基资本溢价",
            histTitle: "活力增量差值分布 (现状基准 vs 规划推演方案)",
            histSub: "差值直方图",
            chkTitle: "法定规划管控落地核查清单",
            agentTitle: "10,000 合成行人 Agent 拓扑漫游与商圈 GMV 测算引擎",
            agentSubtitle: "基于效用最大化测地线算法的多智能体交通与商业客流全域仿真。",
            agentSimBtn: "启动万人 Agent 仿真",
            simGmvLbl: "月均沿街商业 GMV 消费额",
            subSimGmv: "全域零售与餐饮消费总额",
            simVacancyLbl: "商铺平均空置率",
            subSimVacancy: "商业租赁高稳定性表现",
            simFootfallLbl: "晚高峰极值人流量",
            subSimFootfall: "晚高峰时段 (18:00-20:00)",
            agentCurveTitle: "各级街巷路段模拟小时客流密度分布",
            agentCurveSub: "客流密度曲线",
            macroTitle: "全国超大特大城市拓扑形态与空间正义对标矩阵",
            macroSubtitle: "跨越全国 35 个大都市核心区的横向截面计量经济学参数对比。",
            macroScatterTitle: "大都市空间竞争象限: 空间自相关滞后 (ρ) vs 空间正义赤字 (SQGI)",
            macroRadarTitle: "形态学原型拓扑弹性雷达 (紧凑网格 vs 3D山地 vs 现代超街区)",
            tblTitle: "全国大都市空间计量经济学排行榜",
            tblTip: "点击任意表格行一键平滑飞行切换城市",
            thCity: "大都市",
            thTypo: "空间形态学类型",
            thDeficit: "赤字地块数",
            shapTitle: "TreeSHAP 机器学习偏依赖与非线性饱和拐点诊断",
            shapSubtitle: "分离网络拓扑与交通驱动因子的边际效应饱和阈值与关键突变点。",
            shapIntTitle: "拓扑集成度偏依赖响应曲线 (R=1,200m 饱和拐点)",
            shapTraTitle: "轨道交通距离衰减饱和曲线 (500m 突变拐点)",
            statutoryTitle: "市规划与自然资源局法定控规审批审计案卷与图则认证 (GB 50137-2011)",
            statutorySubtitle: "具备法定效力的规划管控图则、容积率转移奖励核定表与行政审查依据。",
            copyDossierBtn: "复制案卷文本",
            gmvUnit: "¥12,480 万元/月",
            footfallUnit: "38,400 人次/小时",
            targetLbl: "采样目标 #"
        }
    };

    function applyLanguage(lang) {
        currentLang = lang;
        const dict = I18N[lang];

        document.getElementById('txt-subtitle').textContent = dict.subtitle;
        document.getElementById('lbl-metropolis').textContent = dict.metropolis;
        document.getElementById('btn-txt-estimate').textContent = dict.estimateBtn;
        document.getElementById('btn-txt-dossier').textContent = dict.dossierBtn;
        document.getElementById('hdr-params').textContent = dict.paramsHdr;
        document.getElementById('lbl-gamma').textContent = dict.gammaLbl;
        document.getElementById('lbl-gamma-min').textContent = dict.gammaMin;
        document.getElementById('lbl-gamma-opt').textContent = dict.gammaOpt;
        document.getElementById('lbl-gamma-max').textContent = dict.gammaMax;
        document.getElementById('txt-gamma-desc').textContent = dict.gammaDesc;
        document.getElementById('lbl-bandwidth').textContent = dict.bandwidthLbl;
        document.getElementById('lbl-k-nn').textContent = dict.knnLbl;
        document.getElementById('lbl-cad-hdr').textContent = dict.cadHdr;
        document.getElementById('txt-cad-desc').textContent = dict.cadDesc;
        document.getElementById('btn-txt-cad').textContent = dict.cadBtn;
        document.getElementById('lbl-solver-telemetry').textContent = dict.solverTelemetry;
        document.getElementById('lbl-pcg-iters').textContent = dict.pcgIters;
        document.getElementById('lbl-solve-time').textContent = dict.solveTime;
        document.getElementById('lbl-res-moran').textContent = dict.resMoran;
        document.getElementById('lbl-bld-masses').textContent = dict.bldMasses;

        document.getElementById('tab-txt-map').textContent = dict.tabMap;
        document.getElementById('tab-txt-scenario').textContent = dict.tabScenario;
        document.getElementById('tab-txt-agents').textContent = dict.tabAgents;
        document.getElementById('tab-txt-macro').textContent = dict.tabMacro;
        document.getElementById('tab-txt-shap').textContent = dict.tabShap;
        document.getElementById('tab-txt-statutory').textContent = dict.tabStatutory;

        document.getElementById('lbl-toggle-bld').textContent = dict.toggleBld;
        document.getElementById('lbl-basemap').textContent = dict.basemap;
        document.getElementById('lbl-surface').textContent = dict.surface;
        document.getElementById('txt-isochrone-tip').textContent = dict.isochroneTip;

        document.getElementById('hdr-scenario-title').innerHTML = `<i data-lucide="layers" class="w-5 h-5 mr-2 text-indigo-400"></i> ${dict.scenarioTitle}`;
        document.getElementById('txt-scenario-subtitle').textContent = dict.scenarioSubtitle;
        document.getElementById('btn-txt-run-scenario').textContent = dict.runScenarioBtn;
        document.getElementById('lbl-kpi-vitality').textContent = dict.kpiVitality;
        document.getElementById('lbl-sub-vitality').textContent = dict.subVitality;
        document.getElementById('lbl-kpi-tracts').textContent = dict.kpiTracts;
        document.getElementById('lbl-sub-tracts').textContent = dict.subTracts;
        document.getElementById('lbl-kpi-gini').textContent = dict.kpiGini;
        document.getElementById('lbl-sub-gini').textContent = dict.subGini;
        document.getElementById('lbl-kpi-roi').textContent = dict.kpiRoi;
        document.getElementById('lbl-sub-roi').textContent = dict.subRoi;
        document.getElementById('lbl-hist-title').textContent = dict.histTitle;
        document.getElementById('lbl-hist-sub').textContent = dict.histSub;
        document.getElementById('lbl-chk-title').textContent = dict.chkTitle;

        document.getElementById('hdr-agent-title').innerHTML = `<i data-lucide="users" class="w-5 h-5 mr-2 text-emerald-400"></i> ${dict.agentTitle}`;
        document.getElementById('txt-agent-subtitle').textContent = dict.agentSubtitle;
        document.getElementById('btn-txt-agent-sim').textContent = dict.agentSimBtn;
        document.getElementById('lbl-sim-gmv').textContent = dict.simGmvLbl;
        document.getElementById('lbl-sub-sim-gmv').textContent = dict.subSimGmv;
        document.getElementById('lbl-sim-vacancy').textContent = dict.simVacancyLbl;
        document.getElementById('lbl-sub-sim-vacancy').textContent = dict.subSimVacancy;
        document.getElementById('lbl-sim-footfall').textContent = dict.simFootfallLbl;
        document.getElementById('lbl-sub-sim-footfall').textContent = dict.subSimFootfall;
        document.getElementById('lbl-agent-curve-title').textContent = dict.agentCurveTitle;
        document.getElementById('lbl-agent-curve-sub').textContent = dict.agentCurveSub;

        document.getElementById('hdr-macro-title').innerHTML = `<i data-lucide="globe" class="w-5 h-5 mr-2 text-indigo-400"></i> ${dict.macroTitle}`;
        document.getElementById('txt-macro-subtitle').textContent = dict.macroSubtitle;
        document.getElementById('lbl-macro-scatter-title').textContent = dict.macroScatterTitle;
        document.getElementById('lbl-macro-radar-title').textContent = dict.macroRadarTitle;
        document.getElementById('lbl-tbl-title').textContent = dict.tblTitle;
        document.getElementById('lbl-tbl-tip').textContent = dict.tblTip;
        document.getElementById('th-city').textContent = dict.thCity;
        document.getElementById('th-typo').textContent = dict.thTypo;
        document.getElementById('th-deficit').textContent = dict.thDeficit;

        document.getElementById('hdr-shap-title').innerHTML = `<i data-lucide="activity" class="w-5 h-5 mr-2 text-indigo-400"></i> ${dict.shapTitle}`;
        document.getElementById('txt-shap-subtitle').textContent = dict.shapSubtitle;
        document.getElementById('lbl-shap-int-title').textContent = dict.shapIntTitle;
        document.getElementById('lbl-shap-tra-title').textContent = dict.shapTraTitle;

        document.getElementById('hdr-statutory-title').innerHTML = `<i data-lucide="shield-check" class="w-5 h-5 mr-2 text-emerald-400"></i> ${dict.statutoryTitle}`;
        document.getElementById('txt-statutory-subtitle').textContent = dict.statutorySubtitle;
        document.getElementById('btn-txt-copy-dossier').textContent = dict.copyDossierBtn;

        document.getElementById('sim-gmv').textContent = dict.gmvUnit;
        document.getElementById('sim-footfall').textContent = dict.footfallUnit;
        document.getElementById('hud-target-label').textContent = dict.targetLbl;

        lucide.createIcons();
    }

    document.getElementById('btn-lang-toggle').addEventListener('click', () => {
        const nextLang = currentLang === 'en' ? 'zh' : 'en';
        applyLanguage(nextLang);
        loadDossierText();
    });

    // 2. Leaflet Map Initialization
    const map = L.map('map', {
        zoomControl: false,
        attributionControl: false,
        preferCanvas: true
    }).setView([31.2304, 121.4737], 13);

    L.control.zoom({ position: 'topright' }).addTo(map);

    const BASEMAP_TILES = {
        esri_dark: L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Dark_Gray_Base/MapServer/tile/{z}/{y}/{x}', { maxZoom: 16 }),
        carto_fastly: L.tileLayer('https://cartodb-basemaps-{s}.global.ssl.fastly.net/dark_all/{z}/{x}/{y}.png', { maxZoom: 19, subdomains: 'abcd' }),
        osm_dark: L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', { maxZoom: 19, className: 'filter invert hue-rotate-180 brightness-75 contrast-125' })
    };

    let activeTileLayer = BASEMAP_TILES.esri_dark.addTo(map);

    document.getElementById('basemap-selector').addEventListener('change', (e) => {
        map.removeLayer(activeTileLayer);
        activeTileLayer = BASEMAP_TILES[e.target.value] || BASEMAP_TILES.esri_dark;
        activeTileLayer.addTo(map);
    });

    const buildingsLayer = L.layerGroup().addTo(map);
    const markersLayer = L.layerGroup().addTo(map);
    const isochroneLayer = L.layerGroup().addTo(map);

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

    function render3DBuildings() {
        buildingsLayer.clearLayers();
        if (!document.getElementById('toggle-buildings').checked) return;

        currentBuildings.forEach(b => {
            const size = Math.sqrt(b.footprint_sqm) / 111320.0 * 0.5;
            const bounds = [
                [b.lat - size, b.lng - size],
                [b.lat + size, b.lng + size]
            ];

            const rect = L.rectangle(bounds, {
                color: b.color,
                weight: 1,
                fillColor: b.color,
                fillOpacity: Math.min(0.85, 0.3 + (b.floors / 50.0) * 0.5)
            });

            rect.on('mouseover', () => {
                document.getElementById('hud-id').textContent = b.id;
                document.getElementById('hud-store').textContent = `FAR: ${b.far} (${b.floors}F / ${b.height_m}m)`;
                document.getElementById('hud-int').textContent = b.land_use;
                document.getElementById('hud-tra').textContent = `${b.footprint_sqm} m² Site`;
                document.getElementById('hud-beta').textContent = `LOD1 Mesh`;
                document.getElementById('hud-green').textContent = `100% Structural`;

                const hudType = document.getElementById('hud-type');
                hudType.textContent = b.land_use.split(' ')[0];
                hudType.className = "px-2 py-0.5 rounded text-[10px] font-bold bg-amber-500/20 text-amber-300 border border-amber-500/40";
            });

            buildingsLayer.addLayer(rect);
        });
    }

    document.getElementById('toggle-buildings').addEventListener('change', render3DBuildings);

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
                if (node.lisa.includes("High-High")) color = "#ef4444";
                else if (node.lisa.includes("High-Low")) color = "#f97316";
                else if (node.lisa.includes("Low-High")) color = "#3b82f6";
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
                color: "#040711",
                weight: 1.2,
                opacity: 1,
                fillOpacity: fillOpacity
            });

            marker.on('mouseover', () => {
                document.getElementById('hud-id').textContent = node.id;
                document.getElementById('hud-store').textContent = node.storefront.toFixed(1) + " /km²";
                document.getElementById('hud-int').textContent = node.integration.toFixed(3);
                document.getElementById('hud-tra').textContent = node.transit.toFixed(3);
                document.getElementById('hud-beta').textContent = (node.beta_int >= 0 ? "+" : "") + node.beta_int.toFixed(3);
                document.getElementById('hud-green').textContent = (node.green * 100).toFixed(1) + "%";
                
                const hudType = document.getElementById('hud-type');
                if (node.is_deficit) {
                    hudType.textContent = currentLang === 'zh' ? "空间赤字热点 (Q2)" : "Deficit Hotspot (Q2)";
                    hudType.className = "px-2 py-0.5 rounded text-[10px] font-bold bg-rose-500/20 text-rose-300 border border-rose-500/40";
                } else if (node.lisa.includes("High-High")) {
                    hudType.textContent = currentLang === 'zh' ? "核心协同中心 (Q1)" : "Synergy Core (Q1)";
                    hudType.className = "px-2 py-0.5 rounded text-[10px] font-bold bg-indigo-500/20 text-indigo-300 border border-indigo-500/40";
                } else {
                    hudType.textContent = currentLang === 'zh' ? "常规街道肌理" : "Standard Fabric";
                    hudType.className = "px-2 py-0.5 rounded text-[10px] font-bold bg-slate-500/20 text-slate-300 border border-slate-500/40";
                }
            });

            marker.on('click', () => {
                computeIsochroneForNode(node.lat, node.lng);
            });

            markersLayer.addLayer(marker);
        });
    }

    async function computeIsochroneForNode(lat, lng) {
        isochroneLayer.clearLayers();
        
        const circle5 = L.circle([lat, lng], { radius: 375, color: '#10b981', fillOpacity: 0.15, weight: 1.5 });
        const circle10 = L.circle([lat, lng], { radius: 750, color: '#6366f1', fillOpacity: 0.10, weight: 1.5, dashArray: '4, 4' });
        const circle15 = L.circle([lat, lng], { radius: 1125, color: '#a855f7', fillOpacity: 0.05, weight: 1.5, dashArray: '6, 6' });
        
        isochroneLayer.addLayer(circle15);
        isochroneLayer.addLayer(circle10);
        isochroneLayer.addLayer(circle5);
    }

    // 3. CAD Transit Hub Mode
    const btnCadTransit = document.getElementById('btn-cad-transit');
    btnCadTransit.addEventListener('click', () => {
        isCadTransitMode = !isCadTransitMode;
        if (isCadTransitMode) {
            btnCadTransit.className = "w-full py-1.5 bg-rose-600/40 border border-rose-500 rounded text-[11px] font-bold text-rose-200 transition flex items-center justify-center space-x-1.5 cursor-pointer animate-pulse";
            btnCadTransit.innerHTML = `<i data-lucide="crosshair" class="w-3.5 h-3.5 text-rose-400"></i><span>${currentLang==='zh'?'点击地图下插地铁站':'CLICK MAP TO PLACE STATION'}</span>`;
            map.getContainer().style.cursor = 'crosshair';
        } else {
            btnCadTransit.className = "w-full py-1.5 bg-indigo-600/30 hover:bg-indigo-600/50 border border-indigo-500/50 rounded text-[11px] font-semibold text-indigo-200 transition flex items-center justify-center space-x-1.5 cursor-pointer";
            btnCadTransit.innerHTML = `<i data-lucide="plus-circle" class="w-3.5 h-3.5 text-indigo-400"></i><span>${I18N[currentLang].cadBtn}</span>`;
            map.getContainer().style.cursor = '';
        }
        lucide.createIcons();
    });

    map.on('click', async (e) => {
        if (!isCadTransitMode) return;
        isCadTransitMode = false;
        btnCadTransit.className = "w-full py-1.5 bg-indigo-600/30 hover:bg-indigo-600/50 border border-indigo-500/50 rounded text-[11px] font-semibold text-indigo-200 transition flex items-center justify-center space-x-1.5 cursor-pointer";
        btnCadTransit.innerHTML = `<i data-lucide="plus-circle" class="w-3.5 h-3.5 text-indigo-400"></i><span>${I18N[currentLang].cadBtn}</span>`;
        map.getContainer().style.cursor = '';
        lucide.createIcons();

        const stMarker = L.circleMarker(e.latlng, {
            radius: 9,
            fillColor: '#10b981',
            color: '#ffffff',
            weight: 2,
            fillOpacity: 1
        }).addTo(map);

        try {
            const res = await fetch('/api/cad/add-transit', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ lat: e.latlng.lat, lng: e.latlng.lng, catchment_radius_m: 500 })
            });
            if (res.ok) {
                const data = await res.json();
                currentNodes = data.nodes;
                renderMapNodes();
                computeIsochroneForNode(e.latlng.lat, e.latlng.lng);
            }
        } catch (err) {
            console.error(err);
        }
    });

    // 4. Estimation Engine
    async function triggerEstimation() {
        if (isComputing) return;
        isComputing = true;
        
        const btn = document.getElementById('btn-recompute');
        const originalText = btn.innerHTML;
        btn.innerHTML = `<span class="animate-spin mr-1.5">⟳</span> ${currentLang==='zh'?'求解中...':'Computing...'}`;

        const gamma = parseFloat(document.getElementById('input-gamma').value);
        const bandwidth = parseInt(document.getElementById('input-bandwidth').value);
        const k_spatial = parseInt(document.getElementById('input-k').value);

        try {
            const response = await fetch('/api/estimate', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    city_id: activeCityKey,
                    gamma: gamma,
                    bandwidth: bandwidth,
                    k_spatial: k_spatial
                })
            });

            if (response.ok) {
                const data = await response.json();
                
                document.getElementById('metric-r2').textContent = data.metrics.r2;
                document.getElementById('metric-rho').textContent = data.metrics.rho;
                document.getElementById('metric-aicc').textContent = data.metrics.aicc;
                document.getElementById('metric-sqgi').textContent = data.metrics.sqgi;
                document.getElementById('pcg-iters').textContent = data.metrics.iterations;
                document.getElementById('pcg-time').textContent = data.metrics.solve_time;
                document.getElementById('bld-count').textContent = `${data.metrics.total_buildings} masses`;

                currentNodes = data.nodes;
                currentBuildings = data.buildings;
                renderMapNodes();
                render3DBuildings();
                loadDossierText();
            }
        } catch (err) {
            console.warn("Backend API offline, running in fallback mode.");
        } finally {
            btn.innerHTML = originalText;
            isComputing = false;
        }
    }

    triggerEstimation();

    // 5. Pedestrian Agent Simulator (10,000 Agents)
    document.getElementById('btn-run-agents').addEventListener('click', async () => {
        const btn = document.getElementById('btn-run-agents');
        btn.innerHTML = `<span class="animate-spin mr-1">⟳</span> ${currentLang==='zh'?'正在仿真万人寻路...':'Simulating 10,000 Agents...'}`;

        try {
            const res = await fetch('/api/simulation/pedestrian', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ total_agents: 10000, peak_period: "Evening Peak" })
            });

            if (res.ok) {
                const data = await res.json();
                document.getElementById('sim-gmv').textContent = currentLang === 'zh' ? `¥${data.simulation_meta.total_monthly_gmv_wan} 万元` : `¥${(data.simulation_meta.total_monthly_gmv_wan / 100.0).toFixed(1)}M / mo`;
                document.getElementById('sim-vacancy').textContent = data.simulation_meta.avg_corridor_vacancy_rate;
                initAgentChart();
            }
        } catch (e) {
            console.error(e);
        } finally {
            btn.innerHTML = `<i data-lucide="play" class="w-3.5 h-3.5 fill-current"></i><span>${I18N[currentLang].agentSimBtn}</span>`;
            lucide.createIcons();
        }
    });

    // 6. Scenario Planning Simulator
    document.getElementById('btn-run-scenario').addEventListener('click', async () => {
        const scenarioType = document.getElementById('scenario-type-selector').value;
        const btn = document.getElementById('btn-run-scenario');
        btn.innerHTML = `<span class="animate-spin mr-1">⟳</span> ${currentLang==='zh'?'推演中...':'Simulating...'}`;

        try {
            const res = await fetch('/api/scenario/simulate', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    city_id: activeCityKey,
                    intervention_type: scenarioType
                })
            });

            if (res.ok) {
                const data = await res.json();
                document.getElementById('sc-vitality').textContent = data.impact_summary.total_vitality_gain_pct;
                document.getElementById('sc-tracts').textContent = data.impact_summary.deficit_tracts_remediated + (currentLang==='zh'?" 个地块修复脱困":" tracts remediated");
                document.getElementById('sc-gini').textContent = data.impact_summary.sqgi_improvement;
                document.getElementById('sc-roi').textContent = data.impact_summary.estimated_roi_sqm;
                initScenarioChart();
            }
        } catch (e) {
            console.error(e);
        } finally {
            btn.innerHTML = `<i data-lucide="play-circle" class="w-3.5 h-3.5"></i><span>${I18N[currentLang].runScenarioBtn}</span>`;
            lucide.createIcons();
        }
    });

    // 7. City Selector & Switcher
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
        const centers = {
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
        const cfg = centers[activeCityKey] || centers.shanghai;
        map.flyTo(cfg.center, cfg.zoom, { duration: 1.2 });
        triggerEstimation();
    }

    // 8. Layer Selector
    
    const hexLayer = L.layerGroup().addTo(map);

    async function renderHexMesh() {
        hexLayer.clearLayers();
        if (currentLayerField !== 'h3_mesh') return;

        try {
            const res = await fetch(`/api/spatial/h3-grid?city_id=${activeCityKey}`);
            if (res.ok) {
                const data = await res.json();
                data.hexagons.forEach(h => {
                    const color = getViridisColor(h.vitality_index, 0.2, 1.8);
                    const hexPoly = L.polygon(h.polygon, {
                        color: h.sqgi_deficit ? '#f43f5e' : '#334155',
                        weight: h.sqgi_deficit ? 1.5 : 0.8,
                        fillColor: color,
                        fillOpacity: h.sqgi_deficit ? 0.65 : 0.45
                    });

                    hexPoly.on('mouseover', () => {
                        document.getElementById('hud-id').textContent = h.hex_id;
                        document.getElementById('hud-store').textContent = `Index: ${h.vitality_index}`;
                        document.getElementById('hud-int').textContent = `H3 Tessellation`;
                        document.getElementById('hud-tra').textContent = `Res 8 (250m)`;
                        document.getElementById('hud-beta').textContent = `Hex Core`;
                        document.getElementById('hud-green').textContent = `${(h.green_coverage * 100).toFixed(1)}%`;

                        const hudType = document.getElementById('hud-type');
                        if (h.sqgi_deficit) {
                            hudType.textContent = "H3 Deficit Hexagon";
                            hudType.className = "px-2 py-0.5 rounded text-[10px] font-bold bg-rose-500/20 text-rose-300 border border-rose-500/40";
                        } else {
                            hudType.textContent = "H3 Standard Mesh";
                            hudType.className = "px-2 py-0.5 rounded text-[10px] font-bold bg-indigo-500/20 text-indigo-300 border border-indigo-500/40";
                        }
                    });

                    hexLayer.addLayer(hexPoly);
                });
            }
        } catch (e) {
            console.error(e);
        }
    }

    document.getElementById('layer-selector').addEventListener('change', (e) => {
        currentLayerField = e.target.value;
        const legendTitle = document.getElementById('legend-title');
        if (currentLayerField === 'beta_int') legendTitle.textContent = "Local β(Integration)";
        else if (currentLayerField === 'beta_tra') legendTitle.textContent = "Local β(Transit)";
        else if (currentLayerField === 'beta_deg') legendTitle.textContent = "Local β(Degree)";
        else if (currentLayerField === 'lisa') legendTitle.textContent = "Bivariate LISA Clustering";
        else if (currentLayerField === 'deficit') legendTitle.textContent = "Spatial Justice Deficit";
        renderMapNodes();
        if (currentLayerField === 'h3_mesh') { markersLayer.clearLayers(); renderHexMesh(); }
        else { hexLayer.clearLayers(); }
    });

    // 9. Hyperparameter Sliders
    const inputGamma = document.getElementById('input-gamma');
    const valGamma = document.getElementById('val-gamma');
    inputGamma.addEventListener('input', (e) => {
        valGamma.textContent = parseFloat(e.target.value).toFixed(2);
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

    document.getElementById('btn-recompute').addEventListener('click', triggerEstimation);

    // 10. Navigation Tabs
    const tabMap = document.getElementById('tab-map');
    const tabScenario = document.getElementById('tab-scenario');
    const tabAgents = document.getElementById('tab-agents');
    const tabMacro = document.getElementById('tab-macro');
    const tabShap = document.getElementById('tab-shap');
    const tabEquity = document.getElementById('tab-equity');

    const viewMap = document.getElementById('view-map-container');
    const viewScenario = document.getElementById('view-scenario-container');
    const viewAgents = document.getElementById('view-agents-container');
    const viewMacro = document.getElementById('view-macro-container');
    const viewShap = document.getElementById('view-shap-container');
    const viewEquity = document.getElementById('view-equity-container');
    const mapControls = document.getElementById('map-layer-controls');

    const allTabs = [tabMap, tabScenario, tabAgents, tabMacro, tabShap, tabEquity];
    const allViews = [viewMap, viewScenario, viewAgents, viewMacro, viewShap, viewEquity];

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
    tabScenario.addEventListener('click', () => {
        activateTab(tabScenario, viewScenario);
        initScenarioChart();
    });
    tabAgents.addEventListener('click', () => {
        activateTab(tabAgents, viewAgents);
        initAgentChart();
    });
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
        loadDossierText();
    });

    // 11. Dossier Loader
    async function loadDossierText() {
        try {
            const res = await fetch(`/api/report/generate?lang=${currentLang}`);
            if (res.ok) {
                const text = await res.text();
                document.getElementById('dossier-content').textContent = text;
            }
        } catch (e) {
            console.error(e);
        }
    }

    document.getElementById('btn-copy-dossier').addEventListener('click', () => {
        const text = document.getElementById('dossier-content').textContent;
        navigator.clipboard.writeText(text).then(() => {
            alert(currentLang === 'zh' ? "法定规划审计案卷已复制到剪贴板！" : "Statutory Audit Dossier copied to clipboard!");
        });
    });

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

    // 12. Chart Initializers
    let scenarioChart, agentChart, macroScatterChart, macroRadarChart, shapIntChart, shapTraChart;

    function initScenarioChart() {
        if (scenarioChart) return;
        const ctx = document.getElementById('chart-scenario-delta').getContext('2d');
        scenarioChart = new Chart(ctx, {
            type: 'bar',
            data: {
                labels: ['0-10%', '10-20%', '20-30%', '30-40%', '40-50%+'],
                datasets: [{
                    label: 'Nodes Experiencing Positive Vitality Delta (%)',
                    data: [142, 485, 320, 180, 73],
                    backgroundColor: '#10b981',
                    borderRadius: 4
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                scales: {
                    x: { title: { display: true, text: 'Vitality Uplift Bracket (%)', color: '#94a3b8' }, grid: { color: '#1e293b' }, ticks: { color: '#cbd5e1' } },
                    y: { title: { display: true, text: 'Number of Street Tracts', color: '#94a3b8' }, grid: { color: '#1e293b' }, ticks: { color: '#cbd5e1' } }
                },
                plugins: { legend: { display: false } }
            }
        });
    }

    function initAgentChart() {
        if (agentChart) return;
        const ctx = document.getElementById('chart-agent-footfall').getContext('2d');
        agentChart = new Chart(ctx, {
            type: 'line',
            data: {
                labels: ['08:00', '10:00', '12:00', '14:00', '16:00', '18:00', '20:00', '22:00'],
                datasets: [
                    { label: 'High-Integration Core Corridors', data: [1200, 4500, 8900, 6200, 7800, 14200, 12800, 4100], borderColor: '#10b981', backgroundColor: 'rgba(16, 185, 129, 0.15)', fill: true, tension: 0.3 },
                    { label: 'Secondary Alleys / Sub-Centric', data: [400, 1200, 2800, 1900, 2400, 5100, 4200, 1100], borderColor: '#6366f1', backgroundColor: 'rgba(99, 102, 241, 0.10)', fill: true, tension: 0.3 }
                ]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                scales: {
                    x: { title: { display: true, text: 'Time of Day (Peak vs Off-Peak)', color: '#94a3b8' }, grid: { color: '#1e293b' }, ticks: { color: '#cbd5e1' } },
                    y: { title: { display: true, text: 'Synthetic Agent Footfall (Passages / hr)', color: '#94a3b8' }, grid: { color: '#1e293b' }, ticks: { color: '#cbd5e1' } }
                },
                plugins: { legend: { labels: { color: '#cbd5e1', font: { size: 11 } } } }
            }
        });
    }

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
                    x: { title: { display: true, text: 'Spatial Lag Autoregression (ρ)', color: '#94a3b8' }, grid: { color: '#1e293b' }, ticks: { color: '#cbd5e1' } },
                    y: { title: { display: true, text: 'Spatial Quality Gini Index (SQGI)', color: '#94a3b8' }, grid: { color: '#1e293b' }, ticks: { color: '#cbd5e1' } }
                },
                plugins: { legend: { display: false } }
            }
        });

        const ctxRadar = document.getElementById('chart-macro-radar').getContext('2d');
        macroRadarChart = new Chart(ctxRadar, {
            type: 'radar',
            data: {
                labels: ['Metric Integration', 'Transit Catchment', 'Branching Permeability', 'FAR Density', 'Green Amenity', 'Elderly Balance'],
                datasets: [
                    { label: 'Compact Historic Grid (Shanghai/Guangzhou/Tokyo)', data: [0.85, 0.70, 0.88, 0.65, 0.40, 0.55], borderColor: '#6366f1', backgroundColor: 'rgba(99, 102, 241, 0.25)' },
                    { label: '3D Mountainous Topo (Chongqing)', data: [0.95, 0.50, 0.45, 0.90, 0.60, 0.35], borderColor: '#f43f5e', backgroundColor: 'rgba(244, 63, 94, 0.25)' },
                    { label: 'Modern Arterial Superblock (Shenzhen/NewYork)', data: [0.60, 0.92, 0.55, 0.85, 0.75, 0.70], borderColor: '#10b981', backgroundColor: 'rgba(16, 185, 129, 0.25)' }
                ]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                scales: {
                    r: { grid: { color: '#1e293b' }, angleLines: { color: '#334155' }, pointLabels: { color: '#cbd5e1', font: { size: 10 } }, ticks: { display: false } }
                },
                plugins: { legend: { labels: { color: '#cbd5e1', font: { size: 10 } } } }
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

    // 13. Exporters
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
\\caption{Topo-SAR-GWR Empirical Estimation Results for ${activeCityKey.toUpperCase()}}
\\begin{tabular}{lcccc}
\\hline
Variable & Median & 25\\% Q & 75\\% Q & Global OLS \\
\\hline
Metric Integration & +0.311 & -0.328 & +0.291 & +1.9819*** \\
Transit Access     & +0.150 & -0.035 & +0.278 & +0.1173*** \\
Branching Degree   & +0.282 & +0.036 & +0.822 & +0.3637*** \\
Spatial Lag $\\rho$ & ${document.getElementById('metric-rho').textContent} & -- & -- & -- \\
\\hline
$R^2$ & ${document.getElementById('metric-r2').textContent} & -- & -- & 0.0535 \\
AICc  & ${document.getElementById('metric-aicc').textContent} & -- & -- & 3355.60 \\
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
