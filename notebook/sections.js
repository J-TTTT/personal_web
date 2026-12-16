// The public site and the dashboard start from the same checked-in content.
window.AtlasContent = (() => {
  const sections = {
    "profile": {label:"个人简介",kind:"",planet:"binary",intro:""},
    "education": {label:"教育经历",kind:"education",planet:"dunes",intro:""},
    "research": {label:"研究方向",kind:"topic",planet:"gas",intro:"从环形山的三维重建到机械臂的采样动作，沿四条轨道探索感知与智能。"},
    "research-log": {label:"研究成果",kind:"study",planet:"frost",intro:"遮住星空背景，或让相机沿轨道转过一个角度。两组对照实验，追踪图像识别的变化。"},
    "work": {label:"工作经历",kind:"work",planet:"volcanic",intro:"从观测站换班到影像复核，记录任务里的分工，也记录怎样把实验交给下一位同伴。"},
    "projects": {label:"代表性项目",kind:"project",planet:"ringed",intro:"扫描一张桌子的点云，重建桌上的物体，再让机器人试着抓住它。"},
    "honors": {label:"荣誉奖励",kind:"honor",planet:"medal",intro:""},
    "social": {label:"社会工作",kind:"social",planet:"earth",intro:"从一张观测图开始，交换对深空影像的解读，留下下一次共读的问题。"},
    "hobbies": {label:"研究之外",kind:"interest",planet:"mars",intro:"在屋檐下追踪星星的移动，在科幻小说里想象另一片夜空。"},
    "journal": {label:"星际日志",kind:"",planet:"aurora",intro:"写下实验台边的发现、项目里的弯路，还有抬头看星星的夜晚。"}
  };
  const original = window.FIELDNOTES_FILE || NotebookSample.content;
  function defaults(key) {
    const {label,kind,intro}=sections[key];
    if (key==="profile") {
      const profile={...original.profile,label};
      if (profile.name===NotebookSample.content.profile.name) profile.name="";
      return profile;
    }
    if (!kind) return {label,intro};
    return {label,intro,entries:original.entries.filter(e=>e.kind===kind).map(e=>({...e}))};
  }
  // Only the editor and local demo use the seed content.
  function catalog(live) {
    const profile=live.profile || {brand:"",name:"",intro:"",bio:""};
    const entries=Object.values(live).flatMap(section=>section.entries || []);
    return {profile,entries};
  }
  return {sections,defaults,catalog};
})();
