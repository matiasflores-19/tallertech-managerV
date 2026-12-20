module.exports = {
  packagerConfig: {
    asar: true,
    executableName: 'TallerTechManager',
    icon: 'desktop/tallertech',
    ignore: p => !!p && p !== '/' && !/^\/(desktop|server|dist|node_modules|package\.json)(\/|$)/.test(p),
  },
  makers: [],
};
