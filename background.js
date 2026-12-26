chrome.action.onClicked.addListener(async tab => {
  if (!tab.id || !tab.url || new URL(tab.url).hostname !== 'claude.ai') {
    if (tab.id) {
      await chrome.action.setBadgeText({tabId:tab.id,text:'—'});
      await chrome.action.setTitle({tabId:tab.id,title:'Open claude.ai to play'});
    }
    return;
  }
  try {
    const results = await chrome.scripting.executeScript({
      target:{tabId:tab.id},files:['physics.js','art.js','content.js']
    });
    const status = results[0]?.result;
    await chrome.action.setBadgeText({tabId:tab.id,text:status==='on'?'ON':status==='waiting'?'…':''});
    await chrome.action.setBadgeBackgroundColor({tabId:tab.id,color:'#a65b40'});
    await chrome.action.setTitle({tabId:tab.id,title:status==='on'?'Hide Claude Hoops':status==='waiting'?'Waiting for a prompt box; click to hide':'Play Claude Hoops'});
  } catch(e) {
    await chrome.action.setBadgeText({tabId:tab.id,text:'!'});
    await chrome.action.setTitle({tabId:tab.id,title:'Unable to open game. Reload the tab and try again.'});
    console.error(e);
  }
});
chrome.tabs.onUpdated.addListener((id,change)=>{
  if(change.status==='loading') chrome.action.setBadgeText({tabId:id,text:''}).catch(()=>{});
});
