// The joined report. The same case on two platforms has the same name, so without this Allure takes one for a retry of the other.
const platform = (wanted) => ({
  matcher: ({ labels }) => labels.some(({ name, value }) => name === "platform" && value === wanted),
});

export default {
  name: "Galaxy Access",
  environments: { Web: platform("web"), Android: platform("android") },
  plugins: { awesome: { options: { singleFile: true, groupBy: ["subSuite"] } } },
};
