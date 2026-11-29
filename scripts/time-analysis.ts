import { fetchFileTree, fetchCommitHistory } from '../src/lib/github'
import { scanReferences } from '../src/lib/refs/scan'
import { fetchRawFile } from '../src/lib/raw-file'

async function time(owner: string, repo: string) {
  const t0 = performance.now()
  const tree = await fetchFileTree(owner, repo)
  const t1 = performance.now()
  const paths = tree.files.map(f => f.path)
  let tHist = 0, tScan = 0
  const [, scan] = await Promise.all([
    fetchCommitHistory(owner, repo, paths).then(r => { tHist = performance.now() - t1; return r }),
    scanReferences({ allPaths: tree.allPaths, displayedPaths: paths, treeTruncated: tree.treeTruncated, fetchBody: (p, signal) => fetchRawFile(owner, repo, p, signal) })
      .then(r => { tScan = performance.now() - t1; return r }),
  ])
  const t2 = performance.now()
  console.log(`${owner}/${repo}: tree ${(t1 - t0).toFixed(0)}ms, history ${tHist.toFixed(0)}ms, scan ${tScan.toFixed(0)}ms, total ${(t2 - t0).toFixed(0)}ms`, JSON.stringify(scan.ghostDetection))
}

async function main() {
  for (const spec of process.argv.slice(2)) {
    const [o, r] = spec.split('/')
    await time(o, r)
  }
}
main()
