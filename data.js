/* =========================================================
 *  个人宇宙 · 内容配置文件
 *  —— 只需修改本文件即可替换为你自己的信息 ——
 *  目前所有内容均为【示例占位】
 * ========================================================= */
window.SITE_DATA = {
  /* ---------- 恒星（中心）：个人基本信息 ---------- */
  profile: {
    name: "林星河",
    nameEn: "LIN XINGHE",
    initial: "星",
    title: "人工智能方向 · 博士研究生",
    affiliation: "某某大学 · 计算机科学与技术学院",
    location: "中国 · 上海",
    email: "xinghe.lin@example.com",
    motto: "仰望星空，脚踏实地 —— 在数据的宇宙中寻找秩序与规律。",
    bio: "我是一名专注于多模态学习与具身智能的研究者，热衷于让机器像人一样去感知、理解并与真实世界互动。科研之外，我是一名业余天文爱好者，喜欢在城市之外的夜空下拍摄银河。",
    stats: [
      { n: "08", l: "论文发表" },
      { n: "12", l: "项目经历" },
      { n: "05", l: "年科研" },
      { n: "03", l: "国际合作" }
    ],
    links: [
      { label: "GitHub", url: "https://github.com/" },
      { label: "Google Scholar", url: "https://scholar.google.com/" },
      { label: "Email", url: "mailto:xinghe.lin@example.com" },
      { label: "下载简历 CV", url: "#" }
    ],
    tags: ["多模态大模型", "具身智能", "AI for Science", "计算机视觉", "开源爱好者"]
  },

  /* ---------- 行星：各个版块 ----------
   * type: ice | gas | ringed | mars | earth | volcanic | frost | binary（星球外观）
   * kind: timeline | research | projects | hobbies     (内容版式)
   */
  sectors: [
    {
      id: "research",
      name: "研究方向",
      en: "RESEARCH FIELDS",
      code: "NEBULA-02",
      type: "gas",
      color: "#a98bff",
      size: 64,
      moons: 4,
      intro: "每一颗卫星都是一个研究方向，它们共同环绕着同一个问题：机器如何理解世界？",
      kind: "research",
      items: [
        {
          name: "多模态大模型",
          en: "Multimodal Foundation Models",
          color: "#7ad8ff",
          desc: "探索视觉、语言、音频等多种模态的统一表征与对齐机制，提升模型在复杂场景下的推理与泛化能力。",
          keywords: ["视觉-语言对齐", "指令微调", "多模态推理", "幻觉抑制"],
          outputs: ["[CVPR 2025] Aligning Vision and Language via ...", "[NeurIPS 2024] Towards Faithful Multimodal Reasoning ..."]
        },
        {
          name: "具身智能与机器人",
          en: "Embodied Intelligence",
          color: "#ffb36b",
          desc: "让智能体在真实物理世界中感知、规划与行动，研究视觉-语言-动作（VLA）模型与 Sim2Real 迁移。",
          keywords: ["VLA 模型", "机器人操作", "Sim2Real", "世界模型"],
          outputs: ["[CoRL 2025] Language-Corrected Policy Learning ...", "[ICRA 2024] Generalizable Grasping in Open World ..."]
        },
        {
          name: "AI for Science",
          en: "AI for Science",
          color: "#7dffb8",
          desc: "将深度学习用于天文图像分析与科学发现，例如星系形态分类、引力透镜候选体搜寻。",
          keywords: ["天文图像", "星系分类", "科学发现", "不确定性估计"],
          outputs: ["[ApJS 2024] Deep Learning for Galaxy Morphology ..."]
        }
      ]
    },
    {
      id: "research-log",
      name: "研究成果",
      en: "RESEARCH RESULTS",
      code: "AQUILA-01",
      type: "frost",
      color: "#6fd3ff",
      size: 46,
      intro: "从本科第一次走进实验室开始的科研航迹。",
      kind: "timeline",
      items: [
        {
          time: "2023.09 — 至今",
          title: "博士研究生 · 多模态智能实验室",
          org: "某某大学",
          desc: "导师：张教授。研究视觉-语言-动作统一建模，负责实验室具身智能方向的整体技术路线。",
          tags: ["VLM", "Embodied AI"]
        },
        {
          time: "2024.06 — 2024.12",
          title: "访问学者 · Robotics Lab",
          org: "某海外知名大学",
          desc: "参与开放世界机器人操作项目，提出基于语言反馈的策略修正方法，论文已投稿 CoRL。",
          tags: ["国际合作", "Robot Learning"]
        },
        {
          time: "2021.09 — 2023.06",
          title: "硕士研究生 · 计算机视觉组",
          org: "某某大学",
          desc: "研究小样本目标检测与自监督表征学习，发表 CVPR / ICCV 论文各 1 篇。",
          tags: ["CV", "Self-Supervised"]
        },
        {
          time: "2019.03 — 2021.06",
          title: "本科科研助理",
          org: "某某大学 智能感知实验室",
          desc: "参与国家自然科学基金项目，完成遥感图像语义分割子课题，获校级优秀毕业论文。",
          tags: ["Remote Sensing"]
        }
      ]
    },
    {
      id: "work",
      name: "工作经历",
      en: "CAREER TRAJECTORY",
      code: "ARES-04",
      type: "volcanic",
      color: "#ff8a5c",
      size: 44,
      intro: "在产业界的航行记录：把研究带进真实产品。",
      kind: "timeline",
      items: [
        {
          time: "2025.06 — 2025.09",
          title: "研究实习生 · 多模态大模型团队",
          org: "某头部科技公司 AI Lab",
          desc: "参与千亿参数多模态模型的视觉指令微调数据构建与训练，负责幻觉评测体系设计。",
          tags: ["LLM", "数据工程"]
        },
        {
          time: "2022.07 — 2022.12",
          title: "算法实习生 · 自动驾驶感知组",
          org: "某自动驾驶公司",
          desc: "负责 BEV 3D 目标检测模型优化，将端侧推理延迟降低 35%，模型已部署至量产车型。",
          tags: ["3D Detection", "模型部署"]
        },
        {
          time: "2020.07 — 2020.09",
          title: "软件开发实习生",
          org: "某互联网公司",
          desc: "参与后台服务开发与性能调优，获得优秀实习生称号。",
          tags: ["Java", "后端"]
        }
      ]
    },
    {
      id: "projects",
      name: "项目经历",
      en: "PROJECT ARCHIVE",
      code: "SATURNIA-03",
      type: "ringed",
      color: "#ffd27a",
      size: 54,
      intro: "那些从想法变成现实的项目 —— 代码、硬件与很多个深夜。",
      kind: "projects",
      items: [
        {
          name: "StarLens · 天文图像智能分析平台",
          time: "2024 — 至今",
          role: "项目负责人",
          desc: "面向巡天数据的星系形态自动分类与异常天体检测平台，已处理超过 200 万张星系图像。",
          tech: ["PyTorch", "FastAPI", "React", "Docker"],
          link: "#",
          status: "运行中"
        },
        {
          name: "OpenGrasp · 开放世界机械臂抓取",
          time: "2023 — 2024",
          role: "核心开发者",
          desc: "基于视觉-语言模型的零样本抓取系统，在真实场景中对 500+ 未见物体抓取成功率达 87%。",
          tech: ["ROS2", "Isaac Sim", "CLIP", "C++"],
          link: "#",
          status: "已开源"
        },
        {
          name: "MM-Bench-CN · 中文多模态评测基准",
          time: "2023",
          role: "联合发起人",
          desc: "构建覆盖 20 个能力维度的中文多模态评测集，被 30+ 研究团队使用。",
          tech: ["Python", "HuggingFace", "Gradio"],
          link: "#",
          status: "已发布"
        },
        {
          name: "校园导航小程序",
          time: "2020",
          role: "独立开发",
          desc: "本科期间开发的校园 AR 导航微信小程序，累计用户 1.2 万。",
          tech: ["微信小程序", "Three.js"],
          link: "#",
          status: "已归档"
        }
      ]
    },
    {
      id: "social",
      name: "社会活动",
      en: "COMMUNITY ORBIT",
      code: "GAIA-05",
      type: "earth",
      color: "#5effc8",
      size: 48,
      intro: "科研之外，与人连接、为社会发光。",
      kind: "timeline",
      items: [
        {
          time: "2022 — 至今",
          title: "天文科普志愿者",
          org: "上海天文馆",
          desc: "担任周末星空讲解员，累计开展科普讲座 40+ 场，服务公众超过 5000 人次。",
          tags: ["科普", "志愿服务"]
        },
        {
          time: "2024.10",
          title: "学术会议学生志愿者",
          org: "某国际人工智能会议",
          desc: "负责会场协调与海外学者接待，组织青年学者交流夜。",
          tags: ["学术服务"]
        },
        {
          time: "2021 — 2023",
          title: "研究生会 · 学术部部长",
          org: "某某大学",
          desc: "策划「星辰学术沙龙」系列活动 20 期，邀请多位青年学者分享科研经验。",
          tags: ["组织策划", "领导力"]
        },
        {
          time: "2019 暑期",
          title: "支教队队长",
          org: "云南某乡村小学",
          desc: "带领 12 人团队开展为期一个月的支教，开设天文与编程启蒙课程。",
          tags: ["支教", "团队管理"]
        }
      ]
    },
    {
      id: "hobbies",
      name: "兴趣爱好",
      en: "PERSONAL NEBULA",
      code: "ROSETTA-06",
      type: "mars",
      color: "#ff7ad9",
      size: 48,
      intro: "让灵魂保持好奇的那些事。",
      kind: "hobbies",
      items: [
        { icon: "🔭", name: "天文观测", desc: "追过 3 次日全食，最爱夏季银河与猎户座大星云。" },
        { icon: "📷", name: "星空摄影", desc: "作品曾入选国家天文台星空摄影展。" },
        { icon: "📚", name: "科幻阅读", desc: "《三体》《基地》《沙丘》反复重读者。" },
        { icon: "🏃", name: "长跑", desc: "完成过 2 次全程马拉松，PB 3:58。" },
        { icon: "🎹", name: "钢琴", desc: "业余十级，喜欢久石让与 Hans Zimmer。" },
        { icon: "🏔️", name: "徒步", desc: "走过贡嘎、雨崩，在高原上看最纯净的星空。" }
      ],
      favorites: [
        { k: "最爱电影", v: "《星际穿越》《降临》《2001 太空漫游》" },
        { k: "座右铭", v: "We are all in the gutter, but some of us are looking at the stars." }
      ]
    },
    {
      id: "journal",
      name: "星际日志",
      en: "FIELD JOURNAL",
      code: "AURORA-07",
      type: "aurora",
      color: "#7aeaff",
      size: 52,
      kind: "post",
      items: []
    }
  ]
};
