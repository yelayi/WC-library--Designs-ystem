import React, { useState } from "react";
import { describe, it, expect, vi } from "vitest";
import { render, screen, fireEvent, within } from "@testing-library/react";
import {
  Alert,
  Badge,
  Button,
  Checkbox,
  Combobox,
  ConfirmDialog,
  DataTable,
  FileUpload,
  FormSection,
  IconButton,
  Input,
  Modal,
  Pagination,
  ProgressBar,
  RadioGroup,
  Select,
  Sidebar,
  StackedCell,
  StatusBadge,
  StatusCell,
  Switch,
  Menu,
  Tabs,
  cn,
  initialsOf,
  normalizeOptions,
  type Column,
} from "./index";

describe("cn", () => {
  it("lets later classes win and drops falsy values", () => {
    expect(cn("h-11 px-4", false, null, undefined, 0, "h-9")).toBe("px-4 h-9");
    expect(cn("bg-white", "bg-brand-dark")).toBe("bg-brand-dark");
    expect(cn("border-gray-200", "!border-red-500")).toBe(
      "border-gray-200 !border-red-500",
    );
  });
});

describe("utils", () => {
  it("normalizeOptions accepts strings, numbers and objects", () => {
    expect(normalizeOptions(["CH", 5, { value: 1, label: "One" }])).toEqual([
      { value: "CH", label: "CH" },
      { value: "5", label: "5" },
      { value: "1", label: "One", description: undefined, disabled: undefined },
    ]);
  });
  it("initialsOf", () => {
    expect(initialsOf("Anna Maria Keller")).toBe("AK");
    expect(initialsOf("anna")).toBe("AN");
    expect(initialsOf("")).toBe("U");
  });
});

describe("Button", () => {
  it("defaults to type=button and supports loading", () => {
    const onClick = vi.fn();
    const { rerender } = render(<Button onClick={onClick}>Save</Button>);
    const btn = screen.getByRole("button", { name: "Save" });
    expect(btn).toHaveAttribute("type", "button");
    fireEvent.click(btn);
    expect(onClick).toHaveBeenCalledTimes(1);

    rerender(
      <Button loading onClick={onClick}>
        Save
      </Button>,
    );
    expect(btn).toBeDisabled();
    expect(btn).toHaveAttribute("aria-busy", "true");
  });

  it("merges custom classes over defaults", () => {
    render(<Button className="h-14">Tall</Button>);
    expect(screen.getByRole("button")).toHaveClass("h-14");
    expect(screen.getByRole("button")).not.toHaveClass("h-10");
  });

  it("IconButton requires an accessible name", () => {
    render(
      <IconButton aria-label="Delete">
        <span>×</span>
      </IconButton>,
    );
    expect(screen.getByRole("button", { name: "Delete" })).toBeInTheDocument();
  });
});

describe("Input", () => {
  it("links label, error and hint to the input", () => {
    const { rerender } = render(
      <Input label="IBAN" hint="Swiss IBAN" required />,
    );
    const input = screen.getByLabelText(/IBAN/);
    expect(input).toBeRequired();
    expect(input).toHaveAccessibleDescription("Swiss IBAN");

    rerender(<Input label="IBAN" hint="Swiss IBAN" error="Invalid IBAN" />);
    expect(input).toHaveAttribute("aria-invalid", "true");
    expect(input).toHaveAccessibleDescription("Invalid IBAN");
    expect(screen.queryByText("Swiss IBAN")).not.toBeInTheDocument();
  });

  it("passes native props and events through", () => {
    const onChange = vi.fn();
    const ref = React.createRef<HTMLInputElement>();
    render(
      <Input
        label="Name"
        ref={ref}
        name="legalName"
        maxLength={10}
        onChange={onChange}
      />,
    );
    fireEvent.change(screen.getByLabelText("Name"), {
      target: { value: "Müller" },
    });
    expect(onChange).toHaveBeenCalledTimes(1);
    expect(ref.current).toBeInstanceOf(HTMLInputElement);
    expect(ref.current).toHaveAttribute("name", "legalName");
    expect(ref.current).toHaveAttribute("maxLength", "10");
  });

  it("keeps caller classes on the input (legacy !border overrides)", () => {
    render(<Input label="X" className="!border-red-500" />);
    expect(screen.getByLabelText("X")).toHaveClass("!border-red-500");
  });
});

describe("Select", () => {
  it("renders options + placeholder and fires native change events", () => {
    const onChange = vi.fn(
      (e: React.ChangeEvent<HTMLSelectElement>) => e.target.value,
    );
    render(
      <Select
        label="Country"
        placeholder="Select"
        options={["CH", { value: "LI", label: "Liechtenstein" }]}
        value=""
        onChange={onChange}
      />,
    );
    const select = screen.getByRole("combobox", { name: "Country" });
    expect(within(select).getAllByRole("option")).toHaveLength(3);
    fireEvent.change(select, { target: { value: "LI" } });
    expect(onChange.mock.results[0].value).toBe("LI");
  });

  it("also accepts <option> children", () => {
    render(
      <Select label="Lang" defaultValue="de">
        <option value="en">English</option>
        <option value="de">German</option>
      </Select>,
    );
    expect(screen.getByRole("combobox", { name: "Lang" })).toHaveValue("de");
  });
});

describe("Combobox", () => {
  const options = [
    { value: "ebill", label: "eBill" },
    { value: "email", label: "Email" },
    { value: "edi", label: "EDI", disabled: true },
  ];

  it("opens, selects with the mouse and closes", () => {
    const onChange = vi.fn();
    render(
      <Combobox
        label="Channel"
        options={options}
        value="ebill"
        onChange={onChange}
      />,
    );
    fireEvent.click(screen.getByRole("button", { name: /Channel/ }));
    fireEvent.click(screen.getByRole("option", { name: "Email" }));
    expect(onChange).toHaveBeenCalledWith("email");
    expect(screen.queryByRole("listbox")).not.toBeInTheDocument();
  });

  it("supports keyboard and skips disabled options", () => {
    const onChange = vi.fn();
    render(
      <Combobox
        label="Channel"
        options={options}
        value="email"
        onChange={onChange}
      />,
    );
    const trigger = screen.getByRole("button", { name: /Channel/ });
    fireEvent.keyDown(trigger, { key: "ArrowDown" });
    expect(screen.getByRole("listbox")).toBeInTheDocument();
    fireEvent.keyDown(trigger, { key: "ArrowDown" }); // email → (edi disabled) → ebill
    fireEvent.keyDown(trigger, { key: "Enter" });
    expect(onChange).toHaveBeenCalledWith("ebill");
  });

  it("filters when searchable", () => {
    render(
      <Combobox
        label="Channel"
        options={options}
        searchable
        onChange={() => undefined}
      />,
    );
    fireEvent.click(screen.getByRole("button", { name: /Channel/ }));
    fireEvent.change(screen.getByPlaceholderText("Search…"), {
      target: { value: "em" },
    });
    expect(screen.getAllByRole("option")).toHaveLength(1);
  });
});

describe("Choice controls", () => {
  it("Switch is a real switch with label", () => {
    const onCheckedChange = vi.fn();
    render(
      <Switch
        label="Active"
        checked={false}
        onCheckedChange={onCheckedChange}
      />,
    );
    const sw = screen.getByRole("switch", { name: "Active" });
    expect(sw).toHaveAttribute("aria-checked", "false");
    fireEvent.click(sw);
    expect(onCheckedChange).toHaveBeenCalledWith(true);
  });

  it("Switch does nothing when disabled", () => {
    const onCheckedChange = vi.fn();
    render(
      <Switch
        label="Active"
        checked
        disabled
        onCheckedChange={onCheckedChange}
      />,
    );
    fireEvent.click(screen.getByRole("switch"));
    expect(onCheckedChange).not.toHaveBeenCalled();
  });

  it("Checkbox exposes the mixed state", () => {
    render(<Checkbox label="All" indeterminate readOnly />);
    expect(screen.getByRole("checkbox", { name: "All" })).toHaveAttribute(
      "aria-checked",
      "mixed",
    );
  });

  it("RadioGroup selects by label", () => {
    const onChange = vi.fn();
    render(
      <RadioGroup
        label="Frequency"
        value="daily"
        onChange={onChange}
        options={[
          { value: "daily", label: "Daily" },
          { value: "weekly", label: "Weekly" },
        ]}
      />,
    );
    expect(
      screen.getByRole("radiogroup", { name: "Frequency" }),
    ).toBeInTheDocument();
    fireEvent.click(screen.getByText("Weekly"));
    expect(onChange).toHaveBeenCalledWith("weekly");
  });
});

describe("FileUpload", () => {
  it("hands over the chosen files", () => {
    const onFiles = vi.fn();
    render(<FileUpload label="Proof" onFiles={onFiles} accept=".pdf" />);
    const file = new File(["x"], "a.pdf", { type: "application/pdf" });
    fireEvent.change(screen.getByLabelText("Proof"), {
      target: { files: [file] },
    });
    expect(onFiles).toHaveBeenCalledWith([file]);
  });
});

describe("Tabs", () => {
  function Demo() {
    const [v, setV] = useState("a");
    return (
      <Tabs
        value={v}
        onChange={setV}
        items={[
          { id: "a", label: "A" },
          { id: "b", label: "B", disabled: true },
          { id: "c", label: "C", count: 3 },
        ]}
      />
    );
  }

  it("marks the active tab and moves with arrow keys, skipping disabled tabs", () => {
    render(<Demo />);
    const a = screen.getByRole("tab", { name: "A" });
    expect(a).toHaveAttribute("aria-selected", "true");
    fireEvent.keyDown(a, { key: "ArrowRight" });
    expect(screen.getByRole("tab", { name: /C/ })).toHaveAttribute(
      "aria-selected",
      "true",
    );
    fireEvent.keyDown(screen.getByRole("tab", { name: /C/ }), { key: "Home" });
    expect(a).toHaveAttribute("aria-selected", "true");
  });
});

describe("Sidebar", () => {
  const sections = [
    {
      items: [
        { id: "dash", label: "Dashboard" },
        {
          id: "settings",
          label: "Settings",
          children: [
            {
              id: "channels",
              label: "Channels",
              children: [{ id: "email", label: "Email" }],
            },
          ],
        },
      ],
    },
  ];

  it("opens the branch of the active item and marks the current page", () => {
    render(
      <Sidebar
        sections={sections}
        activeId="email"
        onSelect={() => undefined}
      />,
    );
    expect(screen.getByRole("button", { name: "Email" })).toHaveAttribute(
      "aria-current",
      "page",
    );
    expect(screen.getByRole("button", { name: "Settings" })).toHaveAttribute(
      "aria-expanded",
      "true",
    );
  });

  it("toggles groups and reports leaf selection", () => {
    const onSelect = vi.fn();
    render(<Sidebar sections={sections} activeId="dash" onSelect={onSelect} />);
    expect(screen.queryByText("Channels")).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Settings" }));
    fireEvent.click(screen.getByRole("button", { name: "Channels" }));
    fireEvent.click(screen.getByRole("button", { name: "Email" }));
    expect(onSelect).toHaveBeenCalledWith(
      "email",
      expect.objectContaining({ id: "email" }),
      expect.anything(),
    );
  });
});

describe("Modal & ConfirmDialog", () => {
  it("closes on Escape and via the close button", () => {
    const onClose = vi.fn();
    render(
      <Modal open onClose={onClose} title="Add company">
        body
      </Modal>,
    );
    expect(
      screen.getByRole("dialog", { name: "Add company" }),
    ).toBeInTheDocument();
    fireEvent.keyDown(window, { key: "Escape" });
    fireEvent.click(screen.getByRole("button", { name: "Close" }));
    expect(onClose).toHaveBeenCalledTimes(2);
  });

  it("renders nothing when closed", () => {
    render(<Modal open={false} onClose={() => undefined} title="Hidden" />);
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it("ConfirmDialog wires both buttons", () => {
    const onConfirm = vi.fn();
    const onCancel = vi.fn();
    render(
      <ConfirmDialog
        open
        title="Sure?"
        confirmLabel="Yes"
        cancelLabel="No"
        onConfirm={onConfirm}
        onCancel={onCancel}
      />,
    );
    fireEvent.click(screen.getByRole("button", { name: "Yes" }));
    fireEvent.click(screen.getByRole("button", { name: "No" }));
    expect(onConfirm).toHaveBeenCalledTimes(1);
    expect(onCancel).toHaveBeenCalledTimes(1);
  });
});

describe("Feedback", () => {
  it("StatusBadge maps API statuses in any case", () => {
    render(<StatusBadge status="NOT_ALLOWED" label="Not allowed" />);
    expect(screen.getByText("Not allowed")).toHaveClass("text-red-700");
  });

  it("Badge tones", () => {
    render(<Badge tone="success">ok</Badge>);
    expect(screen.getByText("ok")).toHaveClass("bg-green-50");
  });

  it("ProgressBar clamps and switches tone at thresholds", () => {
    const { container, rerender } = render(
      <ProgressBar label="Usage" value={120} />,
    );
    expect(screen.getByRole("progressbar", { name: "Usage" })).toHaveAttribute(
      "aria-valuenow",
      "120",
    );
    expect(screen.getByText("100%")).toBeInTheDocument();
    rerender(<ProgressBar label="Usage" value={96} thresholds />);
    expect(container.querySelector(".bg-\\[\\#DA1E28\\]")).toBeInTheDocument();
  });

  it("Alert uses role=alert for danger", () => {
    render(<Alert tone="danger" title="Failed" />);
    expect(screen.getByRole("alert")).toHaveTextContent("Failed");
  });
});

describe("FormSection", () => {
  it("renders the title and a column grid", () => {
    const { container } = render(
      <FormSection title="Biller details" columns={3}>
        <Input label="A" />
        <FormSection.Full>
          <Input label="B" />
        </FormSection.Full>
      </FormSection>,
    );
    expect(
      screen.getByRole("heading", { name: "Biller details" }),
    ).toBeInTheDocument();
    expect(container.querySelector(".lg\\:grid-cols-3")).toBeInTheDocument();
    expect(container.querySelector(".col-span-full")).toBeInTheDocument();
  });
});

describe("Pagination", () => {
  it("navigates and validates go-to", () => {
    const onPageChange = vi.fn();
    const onInvalidPage = vi.fn();
    render(
      <Pagination
        page={1}
        total={95}
        pageSize={10}
        onPageChange={onPageChange}
        showGoTo
        onInvalidPage={onInvalidPage}
      />,
    );
    expect(screen.getByRole("button", { name: /Previous/ })).toBeDisabled();
    fireEvent.click(screen.getByRole("button", { name: /Next/ }));
    expect(onPageChange).toHaveBeenLastCalledWith(2);
    // Same page list as the library Pagination: 1 2 3 4 ··· 10
    expect(screen.getByRole("button", { name: "1" })).toHaveAttribute(
      "aria-current",
      "page",
    );
    expect(screen.getByText("···")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "10" })).toBeInTheDocument();

    const goTo = screen.getByLabelText("Go to page");
    fireEvent.change(goTo, { target: { value: "99" } });
    fireEvent.click(screen.getByRole("button", { name: "Go" }));
    expect(onInvalidPage).toHaveBeenCalledWith("99");
    fireEvent.change(goTo, { target: { value: "7" } });
    fireEvent.click(screen.getByRole("button", { name: "Go" }));
    expect(onPageChange).toHaveBeenLastCalledWith(7);
  });
});

describe("DataTable", () => {
  interface Row {
    id: string;
    name: string;
    amount: number;
  }
  const rows: Row[] = Array.from({ length: 12 }, (_, i) => ({
    id: `r${i}`,
    name: `Row ${String(i).padStart(2, "0")}`,
    amount: (i * 7) % 12,
  }));
  const columns: Column<Row>[] = [
    { key: "name", header: "Name", sortable: true },
    { key: "amount", header: "Amount", sortable: true, align: "right" },
  ];

  it("pages and sorts in the browser", () => {
    render(<DataTable columns={columns} rows={rows} defaultPageSize={10} />);
    expect(screen.getAllByRole("row")).toHaveLength(11); // header + 10
    fireEvent.click(screen.getByRole("button", { name: /Amount/ }));
    expect(
      screen.getByRole("columnheader", { name: /Amount/ }),
    ).toHaveAttribute("aria-sort", "ascending");
    const firstCell = screen.getAllByRole("row")[1].querySelectorAll("td")[1];
    expect(firstCell).toHaveTextContent("0");
  });

  it("server mode: shows rows as given and reports sort/page changes", () => {
    const onSortChange = vi.fn();
    const onPageChange = vi.fn();
    render(
      <DataTable
        columns={columns}
        rows={rows.slice(0, 5)}
        total={50}
        page={1}
        pageSize={5}
        sort={null}
        onSortChange={onSortChange}
        onPageChange={onPageChange}
      />,
    );
    expect(screen.getAllByRole("row")).toHaveLength(6);
    fireEvent.click(screen.getByRole("button", { name: /Name/ }));
    expect(onSortChange).toHaveBeenCalledWith({
      key: "name",
      direction: "asc",
    });
    fireEvent.click(screen.getByRole("button", { name: "2" }));
    expect(onPageChange).toHaveBeenCalledWith(2);
  });

  it("selects rows and all visible rows", () => {
    const onSelectionChange = vi.fn();
    render(
      <DataTable
        columns={columns}
        rows={rows.slice(0, 3)}
        selectable
        selectedIds={["r1"]}
        onSelectionChange={onSelectionChange}
      />,
    );
    expect(
      screen.getByRole("checkbox", { name: "Select all rows" }),
    ).toHaveAttribute("aria-checked", "mixed");
    fireEvent.click(screen.getByRole("checkbox", { name: "Select all rows" }));
    expect(onSelectionChange).toHaveBeenCalledWith(["r1", "r0", "r2"]);
  });

  it("shows the empty state and loading skeleton", () => {
    const { rerender } = render(
      <DataTable columns={columns} rows={[]} empty={<p>Nothing</p>} />,
    );
    expect(screen.getByText("Nothing")).toBeInTheDocument();
    rerender(<DataTable columns={columns} rows={[]} loading loadingRows={3} />);
    expect(screen.getAllByRole("row")).toHaveLength(4);
    rerender(
      <DataTable
        columns={columns}
        rows={[]}
        empty={{ title: "No invoices", description: "Try another filter." }}
      />,
    );
    expect(screen.getByText("No invoices")).toBeInTheDocument();
    expect(screen.getByText("Try another filter.")).toBeInTheDocument();
  });

  it("shows the admin footer: Showing x to y of n entries", () => {
    const { rerender } = render(<DataTable columns={columns} rows={rows} />);
    expect(
      screen.getByText("Showing 1 to 10 of 12 entries"),
    ).toBeInTheDocument();
    rerender(
      <DataTable
        columns={columns}
        rows={rows}
        itemLabel="invoices"
        hidePagination
      />,
    );
    expect(screen.queryByText(/Showing/)).not.toBeInTheDocument();
  });

  it("searches and filters in the browser", () => {
    const filterColumns: Column<Row>[] = [
      { key: "name", header: "Name", filter: { type: "text" } },
      {
        key: "amount",
        header: "Amount",
        filter: { type: "select", options: ["0", "7"] },
      },
    ];
    render(<DataTable columns={filterColumns} rows={rows} searchable />);
    fireEvent.change(screen.getByRole("searchbox"), {
      target: { value: "row 1" },
    });
    // Row 10, Row 11
    expect(screen.getAllByRole("row")).toHaveLength(3);
    fireEvent.change(screen.getByRole("searchbox"), { target: { value: "" } });

    fireEvent.change(screen.getByLabelText("Filter Amount"), {
      target: { value: "7" },
    });
    // amounts are (i*7)%12: 7 for i=1
    expect(screen.getAllByRole("row")).toHaveLength(2);
    expect(screen.getByText("Row 01")).toBeInTheDocument();

    fireEvent.click(
      screen.getByRole("button", { name: "Toggle column filters" }),
    );
    expect(screen.queryByLabelText("Filter Amount")).not.toBeInTheDocument();
  });

  it("server mode: reports search and filters without filtering itself", () => {
    const onSearchChange = vi.fn();
    const onFilterChange = vi.fn();
    render(
      <DataTable
        columns={[{ key: "name", header: "Name", filter: { type: "text" } }]}
        rows={rows.slice(0, 5)}
        total={50}
        page={1}
        pageSize={5}
        search=""
        onSearchChange={onSearchChange}
        filters={{}}
        onFilterChange={onFilterChange}
      />,
    );
    fireEvent.change(screen.getByRole("searchbox"), { target: { value: "x" } });
    fireEvent.change(screen.getByLabelText("Filter Name"), {
      target: { value: "Row 99" },
    });
    expect(onSearchChange).toHaveBeenCalledWith("x");
    expect(onFilterChange).toHaveBeenCalledWith("name", "Row 99");
    expect(screen.getAllByRole("row")).toHaveLength(6);
  });

  it("toolbar tabs and refresh", () => {
    const onTabChange = vi.fn();
    const onRefresh = vi.fn();
    render(
      <DataTable
        columns={columns}
        rows={rows}
        tabs={[
          { id: "all", label: "All" },
          { id: "active", label: "Active" },
        ]}
        activeTab="all"
        onTabChange={onTabChange}
        onRefresh={onRefresh}
      />,
    );
    fireEvent.click(screen.getByRole("tab", { name: "Active" }));
    expect(onTabChange).toHaveBeenCalledWith("active");
    fireEvent.click(screen.getByRole("button", { name: "Refresh table" }));
    expect(onRefresh).toHaveBeenCalled();
  });
});

describe("Table cells", () => {
  it("StackedCell link does not trigger the row click", () => {
    const onRowClick = vi.fn();
    const onOpen = vi.fn();
    render(
      <DataTable
        columns={[
          {
            key: "name",
            header: "Company",
            cell: (r: { id: string; name: string }) => (
              <StackedCell
                primary={r.name}
                secondary="CHE-123"
                onPrimaryClick={onOpen}
              />
            ),
          },
        ]}
        rows={[{ id: "1", name: "Geberit AG" }]}
        onRowClick={onRowClick}
      />,
    );
    fireEvent.click(screen.getByRole("button", { name: "Geberit AG" }));
    expect(onOpen).toHaveBeenCalled();
    expect(onRowClick).not.toHaveBeenCalled();
    expect(screen.getByText("CHE-123")).toBeInTheDocument();
  });

  it("StatusCell variants", () => {
    render(
      <>
        <StatusCell variant="success" label="Delivered" />
        <StatusCell variant="error" label="Failed" />
        <StatusCell variant="neutral" label="Draft" />
      </>,
    );
    expect(screen.getByText("Delivered")).toHaveClass("text-emerald-700");
    expect(screen.getByText("Failed")).toHaveClass("text-red-600");
    expect(screen.getByText("Draft")).toHaveClass("bg-gray-100");
  });
});

describe("Menu", () => {
  const items = [
    { id: "active", label: "Active", selected: true },
    { id: "inactive", label: "Inactive", selected: false },
  ];

  it("opens from the trigger, reports the choice and closes", () => {
    const onSelect = vi.fn();
    render(
      <Menu
        aria-label="Status"
        trigger={<button type="button">Active</button>}
        items={items}
        onSelect={onSelect}
      />,
    );
    const trigger = screen.getByRole("button", { name: "Active" });
    expect(trigger).toHaveAttribute("aria-expanded", "false");
    fireEvent.click(trigger);
    expect(trigger).toHaveAttribute("aria-expanded", "true");
    const menu = screen.getByRole("menu", { name: "Status" });
    expect(
      within(menu).getByRole("menuitemradio", { name: "Active" }),
    ).toHaveAttribute("aria-checked", "true");
    fireEvent.click(within(menu).getByRole("menuitemradio", { name: "Inactive" }));
    expect(onSelect).toHaveBeenCalledWith("inactive", items[1]);
    expect(screen.queryByRole("menu")).toBeNull();
  });

  it("closes on Escape and on an outside click", () => {
    render(
      <div>
        <p>outside</p>
        <Menu trigger={<button type="button">Open</button>} items={items} onSelect={() => {}} />
      </div>,
    );
    fireEvent.click(screen.getByRole("button", { name: "Open" }));
    fireEvent.keyDown(document, { key: "Escape" });
    expect(screen.queryByRole("menu")).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "Open" }));
    fireEvent.mouseDown(screen.getByText("outside"));
    expect(screen.queryByRole("menu")).toBeNull();
  });

  it("uses plain menu items when nothing is a choice", () => {
    render(
      <Menu
        trigger={<button type="button">Actions</button>}
        items={[{ id: "delete", label: "Delete", tone: "danger" }]}
        onSelect={() => {}}
      />,
    );
    fireEvent.click(screen.getByRole("button", { name: "Actions" }));
    expect(screen.getByRole("menuitem", { name: "Delete" })).toHaveClass("text-red-600");
  });
});

describe("Tabs item className", () => {
  it("adds the class to that tab only", () => {
    render(
      <Tabs
        value="a"
        onChange={() => {}}
        items={[
          { id: "a", label: "A", className: "tour-hook-a" },
          { id: "b", label: "B" },
        ]}
      />,
    );
    expect(screen.getByRole("tab", { name: "A" })).toHaveClass("tour-hook-a");
    expect(screen.getByRole("tab", { name: "B" })).not.toHaveClass("tour-hook-a");
  });
});
