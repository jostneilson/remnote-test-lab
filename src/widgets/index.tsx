import {declareIndexPlugin, ReactRNPlugin, WidgetLocation} from '@remnote/plugin-sdk';
async function onActivate(plugin:ReactRNPlugin) {
  await plugin.app.registerWidget('test_lab',WidgetLocation.Popup,{
    dimensions:{height:720,width:'90%'}
  });
  await plugin.app.registerWidget('test_lab_launcher',WidgetLocation.RightSidebar,{
    dimensions:{height:'auto',width:'100%'},
    widgetTabTitle:'Test Lab',
    widgetTabIcon:`${(plugin.rootURL || '').replace(/\/?$/,'/')}logo.svg`
  });
  const open=async()=>{
    const documentId=await plugin.window.getOpenPaneRemId(undefined).catch(()=>undefined);
    await plugin.widget.openPopup('test_lab',{documentId},false);
  };
  await plugin.app.registerCommand({id:'take-test',name:'Test Lab: take a practice test',description:'Take the current test, import questions, or resume an attempt.',action:open});
}
declareIndexPlugin(onActivate,async()=>{});
