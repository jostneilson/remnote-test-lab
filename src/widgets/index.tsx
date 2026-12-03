import {declareIndexPlugin, ReactRNPlugin} from '@remnote/plugin-sdk';
async function onActivate(plugin:ReactRNPlugin) {
  const open=async()=>{
    const documentId=await plugin.window.getOpenPaneRemId(undefined);
    await plugin.window.openWidgetInPane('test_lab',{documentId});
  };
  await plugin.app.registerCommand({id:'take-test',name:'Test Lab: take a practice test',description:'Take the current test, import questions, or resume an attempt.',action:open});
  await plugin.app.registerSidebarButton({id:'open-test-lab',name:'Test Lab',action:open});
}
declareIndexPlugin(onActivate,async()=>{});
