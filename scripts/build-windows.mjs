import { packager } from "@electron/packager"
import path from "node:path"
import { fileURLToPath } from "node:url"
import { copyFile, readFile, readdir, writeFile } from "node:fs/promises"

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..")
const { version } = JSON.parse(await readFile(path.join(root, "package.json"), "utf8"))
const applications = await packager({
  dir: root, name: "Elleson Docs", platform: "win32", arch: "x64",
  out: path.join(root, "dist"), overwrite: true, asar: false,
  electronVersion: "45.7.0", electronZipDir: process.env.ELLESON_ELECTRON_ZIP_DIR,
  icon: path.join(root, "web", "logo.ico"),
  appVersion: version, buildVersion: version,
  win32metadata: { CompanyName: "Elleson", ProductName: "Elleson Docs", FileDescription: "Elleson Docs document viewer" },
  ignore: [/^\/(\.git|\.build|dist|test|android|scripts)(\/|$)/],
  prune: true
})
for (const application of applications) {
  for (const file of ["Install.cmd", "Install-Elleson-Docs.ps1", "START-HERE.txt"]) {
    await copyFile(path.join(root, "scripts", file), path.join(application, file))
  }
  for (const file of ["NOTICE.md", "LICENSE"]) await copyFile(path.join(root, file), path.join(application, file))
  // Check packaged assets against their original bytes before distributing.
  const bundled=path.join(application,'resources','app')
  async function verify(relative){
    for(const item of await readdir(path.join(bundled,relative),{withFileTypes:true})){
      const name=path.join(relative,item.name)
      if(item.isDirectory()){await verify(name);continue}
      if(!item.isFile()||name==='package.json'||item.name==='.package-lock.json')continue
      const original=await readFile(path.join(root,name))
      const destination=path.join(bundled,name)
      if(!original.equals(await readFile(destination))){
        await writeFile(destination,original)
        if(!original.equals(await readFile(destination)))throw Error('Package verification failed for '+name)
      }
    }
  }
  await verify('')
  console.log(application)
}
